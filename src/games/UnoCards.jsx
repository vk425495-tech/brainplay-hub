import React, { useState, useEffect, useRef } from 'react';
import { RotateCcw } from 'lucide-react';
import WinnerOverlay from '../components/WinnerOverlay';
import { sfx } from '../utils/sound';
import { launchConfetti } from '../utils/confetti';

const COLORS = ['red', 'blue', 'green', 'yellow'];
const COLOR_HEX = {
  red: '#EF4444',
  blue: '#2563EB',
  green: '#10B981',
  yellow: '#F59E0B',
  wild: '#1E1B4B',
};

function buildDeck() {
  const deck = [];
  let id = 1;
  for (const color of COLORS) {
    deck.push({ id: id++, color, val: '0' });
    for (let n = 1; n <= 9; n++) {
      deck.push({ id: id++, color, val: String(n) });
    }
    deck.push({ id: id++, color, val: 'SKIP' });
    deck.push({ id: id++, color, val: 'REV' });
    deck.push({ id: id++, color, val: '+2' });
  }
  for (let i = 0; i < 4; i++) {
    deck.push({ id: id++, color: 'wild', val: 'WILD' });
    deck.push({ id: id++, color: 'wild', val: '+4' });
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function canPlay(card, top, activeColor) {
  if (!card) return false;
  if (card.color === 'wild') return true;
  if (card.color === activeColor) return true;
  if (top && card.val === top.val) return true;
  return false;
}

function cardLabel(val) {
  if (val === 'SKIP') return '⊘';
  if (val === 'REV') return '⇄';
  if (val === 'WILD') return '🌈';
  return val;
}

export function createInitialUnoState(players) {
  const deck = buildDeck();
  const hands = players.map(() => deck.splice(0, 7));
  let startIdx = deck.findIndex((c) => c.color !== 'wild');
  if (startIdx === -1) startIdx = 0;
  const top = deck.splice(startIdx, 1)[0];
  return {
    deck,
    discard: [top],
    hands,
    activeColor: top.color,
    turn: 0,
    dir: 1,
    scores: players.map(() => 0),
    winner: null,
    phase: 'playing',
    message: `${players[0]?.name || 'Player 1'} ki baari — color ya symbol match karo!`,
    seq: 1,
  };
}

export default function UnoCards({
  players,
  mode,
  youId,
  remoteState,
  onSyncState,
  onGameFinish,
  onExit,
}) {
  const [state, setState] = useState(() => remoteState || createInitialUnoState(players));
  const [pendingWildCardId, setPendingWildCardId] = useState(null);
  const stateRef = useRef(state);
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
      launchConfetti(55);
      onGameFinish(players[stamped.winner], stamped.scores[stamped.winner] || 200, 'uno');
    }
  };

  const refillIfNeeded = (deck, discard) => {
    if (deck.length >= 6 || discard.length <= 2) return { deck, discard };
    const top = discard[discard.length - 1];
    const rest = discard.slice(0, -1);
    for (let i = rest.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [rest[i], rest[j]] = [rest[j], rest[i]];
    }
    return { deck: [...deck, ...rest], discard: [top] };
  };

  const playCard = (seat, cardId, chosenColor = null) => {
    commit((prev) => {
      if (prev.phase !== 'playing' || prev.turn !== seat) return null;
      const hand = [...(prev.hands[seat] || [])];
      const idx = hand.findIndex((c) => c.id === cardId);
      if (idx === -1) return null;
      const card = hand[idx];
      const top = prev.discard[prev.discard.length - 1];
      if (!canPlay(card, top, prev.activeColor)) return null;

      hand.splice(idx, 1);
      const hands = prev.hands.map((h, i) => (i === seat ? hand : [...h]));
      let { deck, discard } = refillIfNeeded([...prev.deck], [...prev.discard, card]);
      const nextColor = card.color === 'wild' ? (chosenColor || 'red') : card.color;
      let dir = prev.dir || 1;
      const n = players.length;
      const step = (from, delta = 1) => (from + dir * delta + n * 4) % n;
      let nextTurn = step(seat, 1);
      let note = `${players[seat]?.name} ne ${card.val} khela!`;

      if (card.val === 'REV') {
        if (n === 2) {
          nextTurn = seat;
          note = `${players[seat]?.name}: Reverse! Extra turn!`;
        } else {
          dir = -dir;
          nextTurn = step(seat, 1);
          note = `${players[seat]?.name}: Direction Reverse!`;
        }
      } else if (card.val === 'SKIP') {
        nextTurn = step(seat, 2);
        note = `${players[seat]?.name}: Skip!`;
      } else if (card.val === '+2') {
        const victim = step(seat, 1);
        const drawn = deck.splice(0, 2);
        hands[victim] = [...hands[victim], ...drawn];
        nextTurn = step(seat, 2);
        note = `${players[victim]?.name} ko +2 cards mile!`;
      } else if (card.val === '+4') {
        const victim = step(seat, 1);
        const drawn = deck.splice(0, 4);
        hands[victim] = [...hands[victim], ...drawn];
        nextTurn = step(seat, 2);
        note = `${players[victim]?.name} ko +4 cards! Color: ${nextColor.toUpperCase()}`;
      } else if (card.val === 'WILD') {
        note = `Color badal kar ${nextColor.toUpperCase()} hua!`;
      }

      sfx.chitFlip();
      const scores = [...prev.scores];
      scores[seat] = (scores[seat] || 0) + 10;

      if (hand.length === 0) {
        scores[seat] += 150;
        return {
          ...prev,
          deck,
          discard,
          hands,
          scores,
          activeColor: nextColor,
          dir,
          winner: seat,
          phase: 'finished',
          message: `🎉 UNO! ${players[seat]?.name} ne saare cards khatam kar diye!`,
        };
      }
      if (hand.length === 1) {
        note = `🔥 UNO! ${players[seat]?.name} ka sirf 1 card bacha!`;
      }
      return {
        ...prev,
        deck,
        discard,
        hands,
        scores,
        activeColor: nextColor,
        dir,
        turn: nextTurn,
        message: note,
      };
    });
  };

  const drawCard = (seat) => {
    commit((prev) => {
      if (prev.phase !== 'playing' || prev.turn !== seat) return null;
      let { deck, discard } = refillIfNeeded([...prev.deck], [...prev.discard]);
      if (!deck.length) return null;
      const drawn = deck.shift();
      const hands = prev.hands.map((h, i) => (i === seat ? [...h, drawn] : [...h]));
      const n = players.length;
      const nextTurn = (seat + (prev.dir || 1) + n * 4) % n;
      sfx.tap();
      return {
        ...prev,
        deck,
        discard,
        hands,
        turn: nextTurn,
        message: `${players[seat]?.name} ne 1 card uthaya. Ab ${players[nextTurn]?.name} ki baari!`,
      };
    });
  };

  const canAct =
    state.phase === 'playing' &&
    (mode === 'online' ? state.turn === mySeat : !players[state.turn]?.isBot);

  // Bot AI
  useEffect(() => {
    if (state.phase !== 'playing') return;
    if (!players[state.turn]?.isBot) return;
    if (mode === 'online' && players[0]?.id !== youId) return;

    const t = setTimeout(() => {
      const cur = stateRef.current;
      const top = cur.discard[cur.discard.length - 1];
      const hand = cur.hands[cur.turn] || [];
      const playable = hand.filter((c) => canPlay(c, top, cur.activeColor));
      if (!playable.length) {
        drawCard(cur.turn);
        return;
      }
      const pick = playable.find((c) => c.color !== 'wild') || playable[0];
      if (pick.color === 'wild') {
        const counts = { red: 0, blue: 0, green: 0, yellow: 0 };
        hand.forEach((c) => { if (counts[c.color] !== undefined) counts[c.color] += 1; });
        const bestColor = Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
        playCard(cur.turn, pick.id, bestColor);
      } else {
        playCard(cur.turn, pick.id);
      }
    }, 820);
    return () => clearTimeout(t);
  }, [state.phase, state.turn, state.seq]);

  const humanSeats = players.map((p, i) => (!p.isBot ? i : -1)).filter((i) => i !== -1);
  const viewSeat = mode === 'online'
    ? mySeat
    : (humanSeats.length === 1 ? humanSeats[0] : (players[state.turn]?.isBot ? humanSeats[0] || 0 : state.turn));

  const myHand = state.hands[viewSeat] || [];
  const topCard = state.discard[state.discard.length - 1];

  const standings = players
    .map((p, i) => ({
      ...p,
      score: Math.max(0, 100 - (state.hands[i]?.length || 0) * 10) + (state.scores[i] || 0),
      scoreLabel: `${state.hands[i]?.length || 0} cards left`,
    }))
    .sort((a, b) => b.score - a.score);

  return (
    <div className="game-screen mg-wrap">
      <div className="mg-topbar">
        <div className="mg-title">🃏 Mini Uno</div>
        <button
          type="button"
          className="btn-ghost mg-sm-btn"
          onClick={() => {
            setPendingWildCardId(null);
            commit(createInitialUnoState(players));
          }}
        >
          <RotateCcw size={14} /> New Deal
        </button>
      </div>

      <div className="mg-players-row">
        {players.map((p, idx) => (
          <div
            key={p.id || idx}
            className={`mg-player-chip ${state.turn === idx && state.phase === 'playing' ? 'active' : ''}`}
          >
            <span>{p.avatar}</span>
            <strong>{p.name}</strong>
            <span className="mg-badge">
              {state.hands[idx]?.length || 0} 🃏
            </span>
          </div>
        ))}
      </div>

      <div className="mg-status">{state.message}</div>

      {/* Center Deck + Top Discard Card */}
      <div className="uno-table">
        <button
          type="button"
          className="uno-pile-btn"
          disabled={!canAct}
          onClick={() => drawCard(state.turn)}
        >
          <span className="uno-card back">
            <span style={{ fontSize: '1.1rem' }}>DRAW</span>
            <span style={{ fontSize: '0.72rem', opacity: 0.85 }}>{state.deck.length}</span>
          </span>
        </button>

        {topCard && (
          <div
            className="uno-card top"
            style={{ background: COLOR_HEX[state.activeColor] || '#EF4444' }}
          >
            <span className="uno-card-val">{cardLabel(topCard.val)}</span>
          </div>
        )}

        <div className="uno-color-pill" style={{ background: COLOR_HEX[state.activeColor] }}>
          {state.activeColor?.toUpperCase()}
        </div>
      </div>

      {/* Player Hand */}
      <div className="uno-hand-label">
        {players[viewSeat]?.name} ke cards ({myHand.length}):
      </div>
      <div className="uno-hand">
        {myHand.map((card) => {
          const playable = canAct && state.turn === viewSeat && canPlay(card, topCard, state.activeColor);
          return (
            <button
              key={card.id}
              type="button"
              className={`uno-card hand-card ${playable ? 'playable' : ''}`}
              style={{ background: COLOR_HEX[card.color] || '#1E1B4B' }}
              disabled={!playable}
              onClick={() => {
                if (card.color === 'wild') {
                  setPendingWildCardId(card.id);
                } else {
                  playCard(viewSeat, card.id);
                }
              }}
            >
              <span className="uno-card-val">{cardLabel(card.val)}</span>
            </button>
          );
        })}
      </div>

      {/* Wild Color Picker Modal */}
      {pendingWildCardId !== null && (
        <div className="modal-backdrop" onClick={() => setPendingWildCardId(null)}>
          <div className="modal-card" style={{ textAlign: 'center' }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ marginBottom: 12 }}>Naya Color Chuno!</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              {COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  style={{
                    background: COLOR_HEX[c],
                    color: '#fff',
                    border: 'none',
                    borderRadius: 14,
                    padding: '14px 10px',
                    fontWeight: 900,
                    cursor: 'pointer',
                  }}
                  onClick={() => {
                    const id = pendingWildCardId;
                    setPendingWildCardId(null);
                    playCard(viewSeat, id, c);
                  }}
                >
                  {c.toUpperCase()}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {state.phase === 'finished' && (
        <WinnerOverlay
          title={`UNO! ${players[state.winner]?.name} Wins!`}
          subtitle="Mini Uno Color Cards Champion!"
          standings={standings}
          onPlayAgain={() => {
            setPendingWildCardId(null);
            commit(createInitialUnoState(players));
          }}
          onHome={onExit}
        />
      )}
    </div>
  );
}
