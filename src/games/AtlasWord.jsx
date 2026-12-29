import React, { useState, useEffect, useRef } from 'react';
import { RotateCcw, Lightbulb, Send } from 'lucide-react';
import WinnerOverlay from '../components/WinnerOverlay';
import { sfx } from '../utils/sound';
import { launchConfetti } from '../utils/confetti';

// Rich kid-friendly Atlas word bank (cities, countries, animals, fruits, everyday words)
const WORD_BANK = [
  'apple', 'ant', 'agra', 'america', 'australia', 'almond', 'aeroplane', 'april', 'atlas',
  'ball', 'banana', 'bat', 'bengaluru', 'bihar', 'bhopal', 'brazil', 'bird', 'book', 'blue',
  'cat', 'car', 'chennai', 'china', 'canada', 'cake', 'carrot', 'chair', 'camel', 'cricket',
  'dog', 'delhi', 'deer', 'duck', 'dubai', 'drum', 'doll', 'date', 'donkey', 'diamond',
  'elephant', 'egg', 'eagle', 'england', 'egypt', 'ear', 'engine', 'earth', 'eraser',
  'fish', 'frog', 'fan', 'france', 'flower', 'fox', 'fruit', 'flag', 'forest', 'friend',
  'goa', 'goat', 'grape', 'gujarat', 'germany', 'giraffe', 'green', 'guitar', 'gold', 'glass',
  'hat', 'horse', 'hyderabad', 'house', 'honey', 'heart', 'hill', 'hockey', 'hero', 'hand',
  'india', 'ice', 'indore', 'island', 'iron', 'igloo', 'ink', 'italy', 'insect',
  'jaipur', 'jam', 'japan', 'jug', 'jungle', 'jeep', 'juice', 'jacket', 'joker', 'june',
  'kite', 'king', 'kolkata', 'kanpur', 'kiwi', 'koala', 'key', 'kitten', 'kerala', 'knife',
  'lion', 'lotus', 'lucknow', 'london', 'lemon', 'lamp', 'lake', 'leaf', 'lock', 'ladder',
  'mango', 'mumbai', 'monkey', 'moon', 'mouse', 'milk', 'music', 'mountain', 'map', 'mexico',
  'nagpur', 'nest', 'nepal', 'nose', 'nut', 'night', 'notebook', 'net', 'nurse', 'name',
  'orange', 'owl', 'ocean', 'onion', 'oman', 'office', 'ostrich', 'otter', 'oil', 'oxygen',
  'pune', 'parrot', 'panda', 'peacock', 'patna', 'paris', 'pen', 'pencil', 'pizza', 'park',
  'queen', 'quilt', 'quail', 'quiz', 'quick',
  'rose', 'rabbit', 'rat', 'rain', 'river', 'ranchi', 'rome', 'rice', 'ring', 'rocket',
  'sun', 'shimla', 'surat', 'snake', 'star', 'school', 'ship', 'spain', 'spoon', 'smile',
  'tiger', 'train', 'tree', 'table', 'tokyo', 'tomato', 'turtle', 'toy', 'temple', 'tea',
  'umbrella', 'uncle', 'unicorn', 'udaipur', 'up', 'uttar', 'urn', 'uniform',
  'van', 'vase', 'violin', 'village', 'varanasi', 'vegetable', 'valley', 'voice',
  'water', 'whale', 'wolf', 'watch', 'wheel', 'window', 'white', 'wood', 'world', 'winter',
  'xylophone', 'xray',
  'yak', 'yellow', 'yarn', 'yogurt', 'yoga', 'yard',
  'zebra', 'zoo', 'zero', 'zip', 'zone',
];

const START_WORDS = ['india', 'apple', 'delhi', 'tiger', 'mango', 'jaipur'];

export function createInitialAtlasState(players) {
  const first = START_WORDS[Math.floor(Math.random() * START_WORDS.length)];
  return {
    usedWords: [first],
    lastWord: first,
    requiredLetter: first[first.length - 1].toUpperCase(),
    turn: 0,
    scores: players.map(() => 0),
    lives: players.map(() => 3),
    winner: null,
    phase: 'playing',
    message: `Shuru word: "${first.toUpperCase()}" — ab '${first[first.length - 1].toUpperCase()}' se word bolo!`,
    seq: 1,
  };
}

export default function AtlasWord({
  players,
  mode,
  youId,
  remoteState,
  onSyncState,
  onGameFinish,
  onExit,
}) {
  const [state, setState] = useState(() => remoteState || createInitialAtlasState(players));
  const [input, setInput] = useState('');
  const [hint, setHint] = useState('');
  const [error, setError] = useState('');
  const [timeLeft, setTimeLeft] = useState(25);
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    if (mode !== 'online' || !remoteState) return;
    if ((remoteState.seq || 0) >= (stateRef.current.seq || 0)) {
      setState(remoteState);
      setHint('');
      setError('');
    }
  }, [remoteState, mode]);

  const mySeat = mode === 'online' ? Math.max(0, players.findIndex((p) => p.id === youId)) : null;

  const commit = (updater) => {
    const prev = stateRef.current;
    const next = typeof updater === 'function' ? updater(prev) : updater;
    if (!next) return;
    const stamped = { ...next, seq: (prev.seq || 0) + 1 };
    stateRef.current = stamped;
    setState(stamped);
    if (mode === 'online' && onSyncState) onSyncState(stamped);
    if (stamped.phase === 'finished' && prev.phase !== 'finished' && onGameFinish) {
      sfx.win();
      launchConfetti(48);
      onGameFinish(players[stamped.winner], stamped.scores[stamped.winner] || 0, 'atlas');
    }
  };

  const nextAliveSeat = (fromSeat, lives) => {
    for (let i = 1; i <= players.length; i++) {
      const s = (fromSeat + i) % players.length;
      if ((lives[s] ?? 0) > 0) return s;
    }
    return fromSeat;
  };

  const loseLife = (seat, reason) => {
    commit((prev) => {
      if (prev.phase !== 'playing') return null;
      const lives = [...prev.lives];
      lives[seat] = Math.max(0, (lives[seat] ?? 3) - 1);
      sfx.capture();
      const alive = lives.map((l, i) => (l > 0 ? i : -1)).filter((i) => i !== -1);
      if (alive.length <= 1) {
        const wIdx = alive[0] ?? prev.scores.indexOf(Math.max(...prev.scores));
        return {
          ...prev,
          lives,
          winner: wIdx,
          phase: 'finished',
          message: `🏆 ${players[wIdx]?.name} jeet gaya! (${reason})`,
        };
      }
      const nextTurn = nextAliveSeat(seat, lives);
      return {
        ...prev,
        lives,
        turn: nextTurn,
        message: `${players[seat]?.name}: ${reason} (-1❤️). Ab ${players[nextTurn]?.name} ki baari ('${prev.requiredLetter}' se)!`,
      };
    });
  };

  const submitWord = (raw) => {
    const word = String(raw || '').trim().toLowerCase().replace(/[^a-z]/g, '');
    if (!word || word.length < 2) {
      setError('Kam se kam 2 letters ka English word likho!');
      return;
    }
    const cur = stateRef.current;
    if (word[0].toUpperCase() !== cur.requiredLetter) {
      setError(`Word "${cur.requiredLetter}" letter se shuru hona chahiye!`);
      return;
    }
    if (cur.usedWords.includes(word)) {
      setError(`"${word.toUpperCase()}" pehle use ho chuka hai!`);
      return;
    }

    setError('');
    setInput('');
    setHint('');
    sfx.correct();

    commit((prev) => {
      if (prev.phase !== 'playing') return null;
      const usedWords = [...prev.usedWords, word];
      const scores = [...prev.scores];
      scores[prev.turn] = (scores[prev.turn] || 0) + 10;
      const req = word[word.length - 1].toUpperCase();
      const nextTurn = nextAliveSeat(prev.turn, prev.lives);
      return {
        ...prev,
        usedWords,
        lastWord: word,
        requiredLetter: req,
        scores,
        turn: nextTurn,
        message: `${players[prev.turn]?.name}: "${word.toUpperCase()}" (+10)! Ab '${req}' se bolo!`,
      };
    });
  };

  const canAct =
    state.phase === 'playing' &&
    (mode === 'online' ? state.turn === mySeat : !players[state.turn]?.isBot);

  // Turn timer (25s)
  useEffect(() => {
    setTimeLeft(25);
  }, [state.turn, state.usedWords.length, state.phase]);

  useEffect(() => {
    if (state.phase !== 'playing') return;
    if (players[state.turn]?.isBot) return;
    const id = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          if (canAct) loseLife(stateRef.current.turn, 'Time out!');
          return 25;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [state.phase, state.turn, state.usedWords.length, canAct]);

  // Bot plays from dictionary
  useEffect(() => {
    if (state.phase !== 'playing') return;
    if (!players[state.turn]?.isBot) return;
    if (mode === 'online' && players[0]?.id !== youId) return;

    const t = setTimeout(() => {
      const cur = stateRef.current;
      const req = cur.requiredLetter.toLowerCase();
      const candidates = WORD_BANK.filter((w) => w.startsWith(req) && !cur.usedWords.includes(w));
      if (candidates.length > 0) {
        submitWord(candidates[Math.floor(Math.random() * candidates.length)]);
      } else {
        loseLife(cur.turn, 'Word nahi mila');
      }
    }, 1100);
    return () => clearTimeout(t);
  }, [state.phase, state.turn, state.usedWords.length]);

  const showHint = () => {
    const req = state.requiredLetter.toLowerCase();
    const candidates = WORD_BANK.filter((w) => w.startsWith(req) && !state.usedWords.includes(w));
    if (candidates.length) {
      setHint(candidates[Math.floor(Math.random() * candidates.length)].toUpperCase());
    } else {
      setHint('Koi bhi city/fruit/animal word likho!');
    }
  };

  const standings = players
    .map((p, i) => ({
      ...p,
      score: state.scores[i] || 0,
      scoreLabel: `${state.scores[i] || 0} pts • ${'❤️'.repeat(state.lives[i] || 0) || 'OUT'}`,
    }))
    .sort((a, b) => b.score - a.score);

  return (
    <div className="game-screen mg-wrap">
      <div className="mg-topbar">
        <div className="mg-title">🔤 Atlas Word Chain</div>
        <div className="mg-controls">
          <span className={`mg-timer ${timeLeft <= 6 ? 'low' : ''}`}>⏱ {timeLeft}s</span>
          <button
            type="button"
            className="btn-ghost mg-sm-btn"
            onClick={() => commit(createInitialAtlasState(players))}
          >
            <RotateCcw size={14} /> Restart
          </button>
        </div>
      </div>

      <div className="mg-players-row">
        {players.map((p, idx) => (
          <div
            key={p.id || idx}
            className={`mg-player-chip ${state.turn === idx && state.phase === 'playing' ? 'active' : ''}`}
          >
            <span>{p.avatar}</span>
            <strong>{p.name}</strong>
            <span className="mg-badge">{state.scores[idx] || 0} pts</span>
            <span className="mg-lives">{state.lives[idx] > 0 ? '❤️'.repeat(state.lives[idx]) : 'OUT'}</span>
          </div>
        ))}
      </div>

      <div className="atlas-hero">
        <div className="atlas-prev">Last Word: <strong>{state.lastWord?.toUpperCase()}</strong></div>
        <div className="atlas-next-letter">{state.requiredLetter}</div>
        <div className="atlas-sub">{state.message}</div>
      </div>

      {canAct && (
        <form
          className="atlas-form"
          onSubmit={(e) => {
            e.preventDefault();
            submitWord(input);
          }}
        >
          <input
            type="text"
            className="text-input"
            placeholder={`'${state.requiredLetter}' se word likho…`}
            value={input}
            onChange={(e) => { setInput(e.target.value); setError(''); }}
          />
          <button type="submit" className="btn-primary">
            <Send size={15} /> Go
          </button>
          <button type="button" className="btn-ghost" onClick={showHint} title="Hint">
            <Lightbulb size={15} />
          </button>
        </form>
      )}
      {error && <div className="lk-error" style={{ textAlign: 'center', marginTop: 6 }}>{error}</div>}
      {hint && <div className="atlas-hint">💡 Hint: <strong>{hint}</strong></div>}

      <div className="atlas-history">
        {(state.usedWords || []).slice(-14).reverse().map((w, i) => (
          <span key={`${w}-${i}`} className="atlas-chip">{w.toUpperCase()}</span>
        ))}
      </div>

      {state.phase === 'finished' && (
        <WinnerOverlay
          title={`${players[state.winner]?.name || 'Winner'} Wins!`}
          subtitle="Atlas Word Chain Champion!"
          standings={standings}
          onPlayAgain={() => commit(createInitialAtlasState(players))}
          onHome={onExit}
        />
      )}
    </div>
  );
}
