import React, { useState, useEffect, useRef } from 'react';
import { RotateCcw } from 'lucide-react';
import WinnerOverlay from '../components/WinnerOverlay';
import { sfx } from '../utils/sound';
import { launchConfetti } from '../utils/confetti';

function shuffledBoard() {
  const nums = Array.from({ length: 25 }, (_, i) => i + 1);
  for (let i = nums.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [nums[i], nums[j]] = [nums[j], nums[i]];
  }
  return nums;
}

function countBingoLines(board, calledSet) {
  let lines = 0;
  // Rows
  for (let r = 0; r < 5; r++) {
    if ([0, 1, 2, 3, 4].every((c) => calledSet.has(board[r * 5 + c]))) lines += 1;
  }
  // Cols
  for (let c = 0; c < 5; c++) {
    if ([0, 1, 2, 3, 4].every((r) => calledSet.has(board[r * 5 + c]))) lines += 1;
  }
  // Diagonals
  if ([0, 6, 12, 18, 24].every((i) => calledSet.has(board[i]))) lines += 1;
  if ([4, 8, 12, 16, 20].every((i) => calledSet.has(board[i]))) lines += 1;
  return lines;
}

export function createInitialBingoState(players) {
  return {
    boards: players.map(() => shuffledBoard()),
    called: [],
    lines: players.map(() => 0),
    turn: 0,
    lastNumber: null,
    winner: null,
    phase: 'playing',
    message: `${players[0]?.name || 'Player 1'} apna pehla number tap karein!`,
    seq: 1,
  };
}

export default function Bingo({
  players,
  mode,
  youId,
  remoteState,
  onSyncState,
  onGameFinish,
  onExit,
}) {
  const [state, setState] = useState(() => remoteState || createInitialBingoState(players));
  const [viewSeat, setViewSeat] = useState(0);
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    if (mode !== 'online' || !remoteState) return;
    if ((remoteState.seq || 0) >= (stateRef.current.seq || 0)) {
      setState(remoteState);
    }
  }, [remoteState, mode]);

  const mySeat = mode === 'online' ? Math.max(0, players.findIndex((p) => p.id === youId)) : null;

  // Determine which board to display cleanly (in online: always your own; in local vs bots: seat 0; in pass: current human turn)
  const displaySeat = mode === 'online'
    ? mySeat
    : (players.filter((p) => !p.isBot).length === 1 ? 0 : (players[state.turn]?.isBot ? viewSeat : state.turn));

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
      onGameFinish(players[stamped.winner], 500, 'bingo');
    }
  };

  const callNumber = (num) => {
    commit((prev) => {
      if (prev.phase !== 'playing' || prev.called.includes(num)) return null;
      sfx.tap();
      const called = [...prev.called, num];
      const calledSet = new Set(called);
      const lines = prev.boards.map((b) => countBingoLines(b, calledSet));
      const winnerIdx = lines.findIndex((l) => l >= 5);

      if (winnerIdx !== -1) {
        return {
          ...prev,
          called,
          lines,
          lastNumber: num,
          winner: winnerIdx,
          phase: 'finished',
          message: `🎉 B-I-N-G-O! ${players[winnerIdx]?.name} jeet gaya!`,
        };
      }
      const nextTurn = (prev.turn + 1) % players.length;
      if (mode !== 'online' && !players[nextTurn]?.isBot) setViewSeat(nextTurn);
      return {
        ...prev,
        called,
        lines,
        lastNumber: num,
        turn: nextTurn,
        message: `Number ${num} cut! Ab ${players[nextTurn]?.name} ki baari!`,
      };
    });
  };

  const canAct =
    state.phase === 'playing' &&
    (mode === 'online' ? state.turn === mySeat : !players[state.turn]?.isBot);

  // Bot picks a number that helps complete its own line
  useEffect(() => {
    if (state.phase !== 'playing') return;
    if (!players[state.turn]?.isBot) return;
    if (mode === 'online' && players[0]?.id !== youId) return;

    const t = setTimeout(() => {
      const cur = stateRef.current;
      const calledSet = new Set(cur.called);
      const myBoard = cur.boards[cur.turn] || [];
      const avail = myBoard.filter((n) => !calledSet.has(n));
      if (!avail.length) return;
      const pick = avail[Math.floor(Math.random() * avail.length)];
      callNumber(pick);
    }, 680);
    return () => clearTimeout(t);
  }, [state.phase, state.turn, state.called.length]);

  const calledSet = new Set(state.called);
  const activeBoard = state.boards[displaySeat] || state.boards[0] || [];
  const activeLines = state.lines[displaySeat] || 0;
  const BINGO_LETTERS = ['B', 'I', 'N', 'G', 'O'];

  const standings = players
    .map((p, i) => ({
      ...p,
      score: state.lines[i] || 0,
      scoreLabel: `${state.lines[i] || 0}/5 lines`,
    }))
    .sort((a, b) => b.score - a.score);

  return (
    <div className="game-screen mg-wrap">
      <div className="mg-topbar">
        <div className="mg-title">🔢 Number Bingo</div>
        <button
          type="button"
          className="btn-ghost mg-sm-btn"
          onClick={() => commit(createInitialBingoState(players))}
        >
          <RotateCcw size={14} /> New Board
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
            <span className="mg-badge">{state.lines[idx] || 0}/5</span>
          </div>
        ))}
      </div>

      <div className="mg-status">
        {state.lastNumber ? `Last: #${state.lastNumber} • ` : ''}{state.message}
      </div>

      {/* B-I-N-G-O Header Letters */}
      <div className="bingo-letters">
        {BINGO_LETTERS.map((ltr, idx) => (
          <div key={ltr} className={`bingo-ltr ${idx < activeLines ? 'lit' : ''}`}>
            {ltr}
          </div>
        ))}
      </div>

      <div className="bingo-grid">
        {activeBoard.map((num, idx) => {
          const isCut = calledSet.has(num);
          const isLast = state.lastNumber === num;
          return (
            <button
              key={idx}
              type="button"
              className={`bingo-cell ${isCut ? 'cut' : ''} ${isLast ? 'last' : ''}`}
              disabled={!canAct || isCut}
              onClick={() => callNumber(num)}
            >
              {num}
            </button>
          );
        })}
      </div>

      <div style={{ textAlign: 'center', fontSize: '0.78rem', fontWeight: 700, color: 'var(--ink-soft)', marginTop: 8 }}>
        Viewing: <strong>{players[displaySeat]?.name}</strong> ka secret board ({state.called.length}/25 cut)
      </div>

      {state.phase === 'finished' && (
        <WinnerOverlay
          title={`B-I-N-G-O! ${players[state.winner]?.name} Wins!`}
          subtitle="5 lines complete karke jeet liya!"
          standings={standings}
          onPlayAgain={() => commit(createInitialBingoState(players))}
          onHome={onExit}
        />
      )}
    </div>
  );
}
