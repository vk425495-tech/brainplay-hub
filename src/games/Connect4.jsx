import React, { useState, useEffect, useRef } from 'react';
import { RotateCcw } from 'lucide-react';
import WinnerOverlay from '../components/WinnerOverlay';
import { sfx } from '../utils/sound';
import { launchConfetti } from '../utils/confetti';

const ROWS = 6;
const COLS = 7;

function makeGrid() {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(null));
}

function findDropRow(grid, col) {
  for (let r = ROWS - 1; r >= 0; r--) {
    if (grid[r][col] === null) return r;
  }
  return -1;
}

function checkConnect4(grid) {
  const dirs = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const val = grid[r][c];
      if (val === null) continue;
      for (const [dr, dc] of dirs) {
        const line = [[r, c]];
        let ok = true;
        for (let k = 1; k < 4; k++) {
          const nr = r + dr * k;
          const nc = c + dc * k;
          if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS || grid[nr][nc] !== val) {
            ok = false;
            break;
          }
          line.push([nr, nc]);
        }
        if (ok) return { winner: val, line };
      }
    }
  }
  if (grid[0].every((x) => x !== null)) return { winner: 'draw', line: [] };
  return null;
}

function pickBotCol(grid, botIdx) {
  const oppIdx = botIdx === 0 ? 1 : 0;
  const valid = [];
  for (let c = 0; c < COLS; c++) if (findDropRow(grid, c) !== -1) valid.push(c);
  if (!valid.length) return -1;

  for (const c of valid) {
    const r = findDropRow(grid, c);
    const copy = grid.map((row) => [...row]);
    copy[r][c] = botIdx;
    if (checkConnect4(copy)?.winner === botIdx) return c;
  }
  for (const c of valid) {
    const r = findDropRow(grid, c);
    const copy = grid.map((row) => [...row]);
    copy[r][c] = oppIdx;
    if (checkConnect4(copy)?.winner === oppIdx) return c;
  }
  // Prefer center columns
  const pref = [3, 2, 4, 1, 5, 0, 6];
  for (const c of pref) {
    if (valid.includes(c) && Math.random() < 0.72) return c;
  }
  return valid[Math.floor(Math.random() * valid.length)];
}

export function createInitialConnect4State(players) {
  return {
    grid: makeGrid(),
    turn: 0,
    scores: [0, 0],
    winLine: [],
    winner: null,
    lastMove: null,
    phase: 'playing',
    message: `${players[0]?.name || 'Player 1'} (🔴) ki chaal — column tap karein!`,
    seq: 1,
  };
}

export default function Connect4({
  players: rawPlayers,
  mode,
  youId,
  remoteState,
  onSyncState,
  onGameFinish,
  onExit,
}) {
  const players = rawPlayers.slice(0, 2);
  const [state, setState] = useState(() => remoteState || createInitialConnect4State(players));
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
    if (stamped.phase === 'finished' && prev.phase !== 'finished' && onGameFinish && stamped.winner !== 'draw') {
      sfx.win();
      launchConfetti(48);
      onGameFinish(players[stamped.winner], stamped.scores[stamped.winner] || 100, 'connect4');
    }
  };

  const dropDisc = (col) => {
    commit((prev) => {
      if (prev.phase !== 'playing') return null;
      const r = findDropRow(prev.grid, col);
      if (r === -1) return null;
      const grid = prev.grid.map((row) => [...row]);
      grid[r][col] = prev.turn;
      sfx.tap();

      const scores = [...prev.scores];
      scores[prev.turn] = (scores[prev.turn] || 0) + 1;

      const res = checkConnect4(grid);
      if (res) {
        if (res.winner === 'draw') {
          return {
            ...prev,
            grid,
            scores,
            lastMove: [r, col],
            winner: 'draw',
            phase: 'finished',
            message: 'Draw! Board bhar gaya!',
          };
        }
        scores[res.winner] += 50;
        return {
          ...prev,
          grid,
          scores,
          lastMove: [r, col],
          winLine: res.line,
          winner: res.winner,
          phase: 'finished',
          message: `🎉 ${players[res.winner]?.name} ne 4-in-a-Row bana diya!`,
        };
      }
      const nextTurn = prev.turn === 0 ? 1 : 0;
      return {
        ...prev,
        grid,
        scores,
        lastMove: [r, col],
        turn: nextTurn,
        message: `${players[nextTurn]?.name} (${nextTurn === 0 ? '🔴' : '🟡'}) ki chaal!`,
      };
    });
  };

  const canAct =
    state.phase === 'playing' &&
    (mode === 'online' ? state.turn === mySeat : !players[state.turn]?.isBot);

  useEffect(() => {
    if (state.phase !== 'playing') return;
    if (!players[state.turn]?.isBot) return;
    if (mode === 'online' && players[0]?.id !== youId) return;
    const t = setTimeout(() => {
      const col = pickBotCol(stateRef.current.grid, stateRef.current.turn);
      if (col >= 0) dropDisc(col);
    }, 560);
    return () => clearTimeout(t);
  }, [state.phase, state.turn, state.seq]);

  const winSet = new Set((state.winLine || []).map(([r, c]) => `${r},${c}`));
  const standings = players
    .map((p, i) => ({ ...p, score: state.scores[i] || 0, scoreLabel: `${state.scores[i] || 0} pts` }))
    .sort((a, b) => b.score - a.score);

  return (
    <div className="game-screen mg-wrap">
      <div className="mg-topbar">
        <div className="mg-title">🔵 Connect 4</div>
        <button
          type="button"
          className="btn-ghost mg-sm-btn"
          onClick={() => commit(createInitialConnect4State(players))}
        >
          <RotateCcw size={14} /> New Game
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
            <span className="mg-badge">{idx === 0 ? '🔴' : '🟡'} {state.scores[idx] || 0}</span>
          </div>
        ))}
      </div>

      <div className="mg-status">{state.message}</div>

      <div className="c4-board">
        {state.grid.map((row, r) =>
          row.map((cell, c) => {
            const isWin = winSet.has(`${r},${c}`);
            const isLast = state.lastMove && state.lastMove[0] === r && state.lastMove[1] === c;
            return (
              <button
                key={`${r}-${c}`}
                type="button"
                className="c4-slot"
                disabled={!canAct || findDropRow(state.grid, c) === -1}
                onClick={() => dropDisc(c)}
                aria-label={`Column ${c + 1}`}
              >
                <span
                  className={`c4-disc ${cell === 0 ? 'p0' : cell === 1 ? 'p1' : ''} ${isWin ? 'win' : ''} ${isLast ? 'last' : ''}`}
                />
              </button>
            );
          })
        )}
      </div>

      {state.phase === 'finished' && (
        <WinnerOverlay
          title={state.winner === 'draw' ? 'Match Draw!' : `${players[state.winner]?.name} Wins!`}
          subtitle="Connect 4 — 4-in-a-Row"
          standings={standings}
          onPlayAgain={() => commit(createInitialConnect4State(players))}
          onHome={onExit}
        />
      )}
    </div>
  );
}
