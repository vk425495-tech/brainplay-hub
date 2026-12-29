import React, { useState, useEffect, useRef } from 'react';
import { RotateCcw } from 'lucide-react';
import WinnerOverlay from '../components/WinnerOverlay';
import { sfx } from '../utils/sound';
import { launchConfetti } from '../utils/confetti';

const EMOJI_PAIRS = ['🦁', '🐼', '🚀', '🍕', '⚽', '🎨', '🦄', '🌟'];

function makeDeck() {
  const arr = [...EMOJI_PAIRS, ...EMOJI_PAIRS].map((emoji, idx) => ({
    id: idx,
    emoji,
    matched: false,
  }));
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function createInitialMemoryState(players) {
  return {
    deck: makeDeck(),
    flipped: [],
    turn: 0,
    scores: players.map(() => 0),
    winner: null,
    phase: 'playing', // 'playing' | 'checking' | 'finished'
    message: `${players[0]?.name || 'Player 1'} do cards khol kar jodi dhundho!`,
    seq: 1,
  };
}

export default function MemoryMatch({
  players,
  mode,
  youId,
  remoteState,
  onSyncState,
  onGameFinish,
  onExit,
}) {
  const [state, setState] = useState(() => remoteState || createInitialMemoryState(players));
  const stateRef = useRef(state);
  const botSeenRef = useRef(new Map());
  stateRef.current = state;

  useEffect(() => {
    if (mode !== 'online' || !remoteState) return;
    if ((remoteState.seq || 0) >= (stateRef.current.seq || 0)) {
      setState(remoteState);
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
      onGameFinish(players[stamped.winner], stamped.scores[stamped.winner] || 0, 'memory');
    }
  };

  const flipCard = (idx) => {
    commit((prev) => {
      if (prev.phase !== 'playing') return null;
      if (prev.deck[idx]?.matched || prev.flipped.includes(idx)) return null;
      sfx.chitFlip();
      botSeenRef.current.set(idx, prev.deck[idx].emoji);
      const flipped = [...prev.flipped, idx];
      if (flipped.length < 2) {
        return { ...prev, flipped };
      }
      return { ...prev, flipped, phase: 'checking' };
    });
  };

  // Resolve flipped pair
  useEffect(() => {
    if (state.phase !== 'checking' || state.flipped.length !== 2) return;
    if (mode === 'online' && players[0]?.id !== youId) return;
    const t = setTimeout(() => {
      commit((prev) => {
        if (prev.phase !== 'checking' || prev.flipped.length !== 2) return null;
        const [a, b] = prev.flipped;
        const deck = prev.deck.map((c) => ({ ...c }));
        const scores = [...prev.scores];
        if (deck[a].emoji === deck[b].emoji) {
          deck[a].matched = true;
          deck[b].matched = true;
          scores[prev.turn] = (scores[prev.turn] || 0) + 1;
          sfx.correct();
          const allMatched = deck.every((c) => c.matched);
          if (allMatched) {
            const maxSc = Math.max(...scores);
            const wIdx = scores.indexOf(maxSc);
            return {
              ...prev,
              deck,
              scores,
              flipped: [],
              winner: wIdx,
              phase: 'finished',
              message: `🏆 ${players[wIdx]?.name} ne sabse zyada pairs banaye!`,
            };
          }
          return {
            ...prev,
            deck,
            scores,
            flipped: [],
            phase: 'playing',
            message: `🎉 Match! ${players[prev.turn]?.name} ko extra chance mila!`,
          };
        }
        const nextTurn = (prev.turn + 1) % players.length;
        return {
          ...prev,
          flipped: [],
          turn: nextTurn,
          phase: 'playing',
          message: `${players[nextTurn]?.name} ki baari!`,
        };
      });
    }, 760);
    return () => clearTimeout(t);
  }, [state.phase, state.flipped.join(',')]);

  const canAct =
    state.phase === 'playing' &&
    (mode === 'online' ? state.turn === mySeat : !players[state.turn]?.isBot);

  // Bot picks smart pairs if seen
  useEffect(() => {
    if (state.phase !== 'playing') return;
    if (!players[state.turn]?.isBot) return;
    if (mode === 'online' && players[0]?.id !== youId) return;

    const t = setTimeout(() => {
      const cur = stateRef.current;
      const hidden = cur.deck
        .map((c, i) => (!c.matched && !cur.flipped.includes(i) ? i : -1))
        .filter((i) => i !== -1);
      if (!hidden.length) return;

      let pick = null;
      if (cur.flipped.length === 1) {
        const firstEmoji = cur.deck[cur.flipped[0]].emoji;
        pick = hidden.find((i) => botSeenRef.current.get(i) === firstEmoji) ?? null;
      } else {
        for (let i = 0; i < hidden.length; i++) {
          const e = botSeenRef.current.get(hidden[i]);
          if (e && hidden.slice(i + 1).some((j) => botSeenRef.current.get(j) === e)) {
            pick = hidden[i];
            break;
          }
        }
      }
      if (pick === null) pick = hidden[Math.floor(Math.random() * hidden.length)];
      flipCard(pick);
    }, 620);
    return () => clearTimeout(t);
  }, [state.phase, state.turn, state.flipped.length]);

  const standings = players
    .map((p, i) => ({ ...p, score: state.scores[i] || 0, scoreLabel: `${state.scores[i] || 0} pairs` }))
    .sort((a, b) => b.score - a.score);

  return (
    <div className="game-screen mg-wrap">
      <div className="mg-topbar">
        <div className="mg-title">🃏 Memory Match</div>
        <button
          type="button"
          className="btn-ghost mg-sm-btn"
          onClick={() => {
            botSeenRef.current.clear();
            commit(createInitialMemoryState(players));
          }}
        >
          <RotateCcw size={14} /> New Deck
        </button>
      </div>

      <div className="mg-players-row">
        {players.map((p, idx) => (
          <div
            key={p.id || idx}
            className={`mg-player-chip ${state.turn === idx && state.phase !== 'finished' ? 'active' : ''}`}
          >
            <span>{p.avatar}</span>
            <strong>{p.name}</strong>
            <span className="mg-badge">{state.scores[idx] || 0} pairs</span>
          </div>
        ))}
      </div>

      <div className="mg-status">{state.message}</div>

      <div className="mem-grid">
        {state.deck.map((card, idx) => {
          const open = card.matched || state.flipped.includes(idx);
          return (
            <button
              key={card.id}
              type="button"
              className={`mem-card ${open ? 'open' : ''} ${card.matched ? 'matched' : ''}`}
              disabled={!canAct || open}
              onClick={() => flipCard(idx)}
            >
              <span>{open ? card.emoji : '❓'}</span>
            </button>
          );
        })}
      </div>

      {state.phase === 'finished' && (
        <WinnerOverlay
          title={`${players[state.winner]?.name || 'Winner'} Wins!`}
          subtitle="Memory Card Match Champion!"
          standings={standings}
          onPlayAgain={() => {
            botSeenRef.current.clear();
            commit(createInitialMemoryState(players));
          }}
          onHome={onExit}
        />
      )}
    </div>
  );
}
