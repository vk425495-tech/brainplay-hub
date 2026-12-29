import React, { useState, useEffect, useRef } from 'react';
import { RotateCcw } from 'lucide-react';
import WinnerOverlay from '../components/WinnerOverlay';
import { sfx } from '../utils/sound';
import { launchConfetti } from '../utils/confetti';

function buildEmptyBoard(size) {
  return Array(size * size).fill(null);
}

function checkWinner(board, size) {
  const need = size === 3 ? 3 : 4;
  const dirs = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const val = board[r * size + c];
      if (val === null) continue;
      for (const [dr, dc] of dirs) {
        const line = [r * size + c];
        let ok = true;
        for (let k = 1; k < need; k++) {
          const nr = r + dr * k;
          const nc = c + dc * k;
          if (nr < 0 || nr >= size || nc < 0 || nc >= size || board[nr * size + nc] !== val) {
            ok = false;
            break;
          }
          line.push(nr * size + nc);
        }
        if (ok) return { winner: val, line };
      }
    }
  }
  if (board.every((cell) => cell !== null)) return { winner: 'draw', line: [] };
  return null;
}

function pickBotMove(board, size, botIdx) {
  const oppIdx = botIdx === 0 ? 1 : 0;
  const empties = [];
  for (let i = 0; i < board.length; i++) if (board[i] === null) empties.push(i);
  if (!empties.length) return -1;

  // 1. Immediate win
  for (const idx of empties) {
    const copy = [...board];
    copy[idx] = botIdx;
    if (checkWinner(copy, size)?.winner === botIdx) return idx;
  }
  // 2. Block opponent win
  for (const idx of empties) {
    const copy = [...board];
    copy[idx] = oppIdx;
    if (checkWinner(copy, size)?.winner === oppIdx) return idx;
  }
  // 3. Prefer center
  const center = Math.floor((size * size) / 2);
  if (board[center] === null) return center;
  // 4. Random empty
  return empties[Math.floor(Math.random() * empties.length)];
}

export function createInitialTicTacToeState(players, size = 3) {
  return {
    size,
    board: buildEmptyBoard(size),
    turn: 0,
    scores: [0, 0],
    round: 1,
    winLine: [],
    roundWinner: null, // 0 | 1 | 'draw' | null
    winner: null,
    phase: 'playing', // 'playing' | 'round_end' | 'finished'
    message: `${players[0]?.name || 'Player 1'} (❌) ki chaal!`,
    seq: 1,
  };
}

export default function TicTacToe({
  players: rawPlayers,
  mode,
  youId,
  remoteState,
  onSyncState,
  onGameFinish,
  onExit,
}) {
  const players = rawPlayers.slice(0, 2);
  const [state, setState] = useState(() => remoteState || createInitialTicTacToeState(players, 3));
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
      const wIdx = stamped.winner === 'draw' ? 0 : stamped.winner;
      sfx.win();
      launchConfetti(45);
      onGameFinish(players[wIdx], stamped.scores[wIdx] || 0, 'tictactoe');
    }
  };

  const playCell = (idx) => {
    commit((prev) => {
      if (prev.phase !== 'playing' || prev.board[idx] !== null) return null;
      const board = [...prev.board];
      board[idx] = prev.turn;
      sfx.tap();
      const res = checkWinner(board, prev.size);
      if (res) {
        const scores = [...prev.scores];
        if (res.winner === 'draw') {
          return {
            ...prev,
            board,
            winLine: [],
            roundWinner: 'draw',
            phase: 'round_end',
            message: 'Draw! Dono barabar rahe!',
          };
        }
        scores[res.winner] += 1;
        const matchWon = scores[res.winner] >= 2;
        if (!matchWon) sfx.correct();
        return {
          ...prev,
          board,
          scores,
          winLine: res.line,
          roundWinner: res.winner,
          winner: matchWon ? res.winner : null,
          phase: matchWon ? 'finished' : 'round_end',
          message: matchWon
            ? `🏆 ${players[res.winner]?.name} ne Best-of-3 jeet liya!`
            : `🎉 ${players[res.winner]?.name} ne Round ${prev.round} jeeta!`,
        };
      }
      const nextTurn = prev.turn === 0 ? 1 : 0;
      return {
        ...prev,
        board,
        turn: nextTurn,
        message: `${players[nextTurn]?.name} (${nextTurn === 0 ? '❌' : '⭕'}) ki chaal!`,
      };
    });
  };

  const canAct =
    state.phase === 'playing' &&
    (mode === 'online' ? state.turn === mySeat : !players[state.turn]?.isBot);

  // Bot turn
  useEffect(() => {
    if (state.phase !== 'playing') return;
    if (!players[state.turn]?.isBot) return;
    if (mode === 'online' && players[0]?.id !== youId) return;
    const t = setTimeout(() => {
      const idx = pickBotMove(stateRef.current.board, stateRef.current.size, stateRef.current.turn);
      if (idx >= 0) playCell(idx);
    }, 520);
    return () => clearTimeout(t);
  }, [state.phase, state.turn, state.round, state.size]);

  const nextRound = () => {
    sfx.tap();
    commit((prev) => ({
      ...prev,
      board: buildEmptyBoard(prev.size),
      turn: prev.round % 2,
      round: prev.round + 1,
      winLine: [],
      roundWinner: null,
      phase: 'playing',
      message: `Round ${prev.round + 1} shuru!`,
    }));
  };

  const switchSize = (nextSize) => {
    if (mode === 'online' && players[0]?.id !== youId) return;
    sfx.tap();
    commit(createInitialTicTacToeState(players, nextSize));
  };

  const standings = players
    .map((p, i) => ({ ...p, score: state.scores[i] || 0, scoreLabel: `${state.scores[i] || 0} wins` }))
    .sort((a, b) => b.score - a.score);

  return (
    <div className="game-screen mg-wrap">
      <div className="mg-topbar">
        <div className="mg-title">❌⭕ Zero-Kanta</div>
        <div className="mg-controls">
          <button
            type="button"
            className={`mg-pill ${state.size === 3 ? 'active' : ''}`}
            onClick={() => switchSize(3)}
          >
            3×3
          </button>
          <button
            type="button"
            className={`mg-pill ${state.size === 5 ? 'active' : ''}`}
            onClick={() => switchSize(5)}
          >
            5×5
          </button>
          <button
            type="button"
            className="btn-ghost mg-sm-btn"
            onClick={() => commit(createInitialTicTacToeState(players, state.size))}
          >
            <RotateCcw size={14} /> Reset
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
            <span className="mg-badge">{idx === 0 ? '❌' : '⭕'} {state.scores[idx] || 0}</span>
          </div>
        ))}
      </div>

      <div className="mg-status">{state.message}</div>

      <div
        className="ttt-grid"
        style={{
          gridTemplateColumns: `repeat(${state.size}, 1fr)`,
          maxWidth: state.size === 3 ? 330 : 380,
        }}
      >
        {state.board.map((cell, idx) => {
          const isWin = state.winLine?.includes(idx);
          return (
            <button
              key={idx}
              type="button"
              className={`ttt-cell ${cell !== null ? 'filled' : ''} ${isWin ? 'win' : ''}`}
              disabled={!canAct || cell !== null}
              onClick={() => playCell(idx)}
            >
              {cell === 0 ? '❌' : cell === 1 ? '⭕' : ''}
            </button>
          );
        })}
      </div>

      {state.phase === 'round_end' && (
        <div className="mg-center-actions">
          <button type="button" className="btn-primary" onClick={nextRound}>
            Next Round ({state.round + 1}) →
          </button>
        </div>
      )}

      {state.phase === 'finished' && (
        <WinnerOverlay
          title={`${players[state.winner]?.name || 'Winner'} Wins!`}
          subtitle="Best-of-3 Zero-Kanta Champion!"
          standings={standings}
          onPlayAgain={() => commit(createInitialTicTacToeState(players, state.size))}
          onHome={onExit}
        />
      )}
    </div>
  );
}
