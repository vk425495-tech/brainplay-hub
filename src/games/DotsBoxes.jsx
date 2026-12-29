import React, { useState, useEffect, useRef } from 'react';
import { RotateCcw } from 'lucide-react';
import WinnerOverlay from '../components/WinnerOverlay';
import { sfx } from '../utils/sound';
import { launchConfetti } from '../utils/confetti';

const N = 4; // 4x4 boxes, 5x5 dots
const TOTAL_BOXES = N * N;

function makeEdgeKey(type, r, c) {
  return `${type}_${r}_${c}`;
}

function getBoxEdges(r, c) {
  return [
    makeEdgeKey('h', r, c),
    makeEdgeKey('h', r + 1, c),
    makeEdgeKey('v', r, c),
    makeEdgeKey('v', r, c + 1),
  ];
}

function allEdgesList() {
  const list = [];
  for (let r = 0; r <= N; r++) {
    for (let c = 0; c < N; c++) list.push(makeEdgeKey('h', r, c));
  }
  for (let r = 0; r < N; r++) {
    for (let c = 0; c <= N; c++) list.push(makeEdgeKey('v', r, c));
  }
  return list;
}

const ALL_EDGES = allEdgesList();

export function createInitialDotsBoxesState(players) {
  return {
    edges: {}, // key -> playerIdx
    boxes: Array(TOTAL_BOXES).fill(null), // playerIdx | null
    scores: players.map(() => 0),
    turn: 0,
    lastEdge: null,
    winner: null,
    phase: 'playing',
    message: `${players[0]?.name || 'Player 1'} kisi bhi line par tap karo!`,
    seq: 1,
  };
}

function pickBotEdge(edges) {
  const free = ALL_EDGES.filter((k) => edges[k] === undefined);
  if (!free.length) return null;

  const boxesTouching = (edgeKey) => {
    let completes = 0;
    let createsThree = false;
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        const be = getBoxEdges(r, c);
        if (!be.includes(edgeKey)) continue;
        const count = be.reduce((acc, k) => acc + (edges[k] !== undefined ? 1 : 0), 0);
        if (count === 3) completes += 1;
        if (count === 2) createsThree = true;
      }
    }
    return { completes, createsThree };
  };

  // 1. Complete a box immediately
  const scoring = free.filter((k) => boxesTouching(k).completes > 0);
  if (scoring.length) return scoring[0];
  // 2. Prefer safe edges that don't give opponent a 3-sided box
  const safe = free.filter((k) => !boxesTouching(k).createsThree);
  if (safe.length) return safe[Math.floor(Math.random() * safe.length)];
  return free[Math.floor(Math.random() * free.length)];
}

export default function DotsBoxes({
  players,
  mode,
  youId,
  remoteState,
  onSyncState,
  onGameFinish,
  onExit,
}) {
  const [state, setState] = useState(() => remoteState || createInitialDotsBoxesState(players));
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
      launchConfetti(48);
      onGameFinish(players[stamped.winner], stamped.scores[stamped.winner] || 0, 'dotsboxes');
    }
  };

  const claimEdge = (edgeKey) => {
    commit((prev) => {
      if (prev.phase !== 'playing' || prev.edges[edgeKey] !== undefined) return null;
      const edges = { ...prev.edges, [edgeKey]: prev.turn };
      const boxes = [...prev.boxes];
      const scores = [...prev.scores];
      let gotBox = 0;

      for (let r = 0; r < N; r++) {
        for (let c = 0; c < N; c++) {
          const idx = r * N + c;
          if (boxes[idx] !== null) continue;
          const be = getBoxEdges(r, c);
          if (be.every((k) => edges[k] !== undefined)) {
            boxes[idx] = prev.turn;
            scores[prev.turn] = (scores[prev.turn] || 0) + 1;
            gotBox += 1;
          }
        }
      }

      if (gotBox > 0) sfx.correct();
      else sfx.tap();

      if (boxes.every((b) => b !== null)) {
        const maxSc = Math.max(...scores);
        const wIdx = scores.indexOf(maxSc);
        return {
          ...prev,
          edges,
          boxes,
          scores,
          lastEdge: edgeKey,
          winner: wIdx,
          phase: 'finished',
          message: `🏆 ${players[wIdx]?.name} ne sabse zyada boxes banaye!`,
        };
      }

      const nextTurn = gotBox > 0 ? prev.turn : (prev.turn + 1) % players.length;
      return {
        ...prev,
        edges,
        boxes,
        scores,
        lastEdge: edgeKey,
        turn: nextTurn,
        message: gotBox > 0
          ? `🎉 Box ban gaya! ${players[prev.turn]?.name} ko extra turn!`
          : `${players[nextTurn]?.name} ki baari!`,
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
      const key = pickBotEdge(stateRef.current.edges);
      if (key) claimEdge(key);
    }, 520);
    return () => clearTimeout(t);
  }, [state.phase, state.turn, state.seq]);

  const gap = 72;
  const pad = 28;
  const size = pad * 2 + N * gap;

  const standings = players
    .map((p, i) => ({ ...p, score: state.scores[i] || 0, scoreLabel: `${state.scores[i] || 0} boxes` }))
    .sort((a, b) => b.score - a.score);

  return (
    <div className="game-screen mg-wrap">
      <div className="mg-topbar">
        <div className="mg-title">⬜ Dots &amp; Boxes</div>
        <button
          type="button"
          className="btn-ghost mg-sm-btn"
          onClick={() => commit(createInitialDotsBoxesState(players))}
        >
          <RotateCcw size={14} /> New Game
        </button>
      </div>

      <div className="mg-players-row">
        {players.map((p, idx) => (
          <div
            key={p.id || idx}
            className={`mg-player-chip ${state.turn === idx && state.phase === 'playing' ? 'active' : ''}`}
            style={{ borderColor: state.turn === idx ? p.color : undefined }}
          >
            <span>{p.avatar}</span>
            <strong>{p.name}</strong>
            <span className="mg-badge" style={{ background: p.color, color: '#fff' }}>
              {state.scores[idx] || 0}
            </span>
          </div>
        ))}
      </div>

      <div className="mg-status">{state.message}</div>

      <div className="db-board-wrap">
        <svg viewBox={`0 0 ${size} ${size}`} className="db-svg">
          {/* Completed boxes */}
          {Array.from({ length: N }).map((_, r) =>
            Array.from({ length: N }).map((__, c) => {
              const owner = state.boxes[r * N + c];
              if (owner === null) return null;
              return (
                <g key={`box-${r}-${c}`}>
                  <rect
                    x={pad + c * gap + 6}
                    y={pad + r * gap + 6}
                    width={gap - 12}
                    height={gap - 12}
                    rx={10}
                    fill={players[owner]?.color || '#6C3BFF'}
                    opacity="0.28"
                  />
                  <text
                    x={pad + c * gap + gap / 2}
                    y={pad + r * gap + gap / 2 + 8}
                    textAnchor="middle"
                    fontSize="24"
                  >
                    {players[owner]?.avatar || '★'}
                  </text>
                </g>
              );
            })
          )}

          {/* Horizontal edges */}
          {Array.from({ length: N + 1 }).map((_, r) =>
            Array.from({ length: N }).map((__, c) => {
              const key = makeEdgeKey('h', r, c);
              const owner = state.edges[key];
              const isLast = state.lastEdge === key;
              return (
                <g
                  key={key}
                  style={{ cursor: canAct && owner === undefined ? 'pointer' : 'default' }}
                  onClick={() => canAct && claimEdge(key)}
                >
                  <line
                    x1={pad + c * gap}
                    y1={pad + r * gap}
                    x2={pad + (c + 1) * gap}
                    y2={pad + r * gap}
                    stroke="transparent"
                    strokeWidth="22"
                  />
                  <line
                    x1={pad + c * gap + 6}
                    y1={pad + r * gap}
                    x2={pad + (c + 1) * gap - 6}
                    y2={pad + r * gap}
                    stroke={owner !== undefined ? (players[owner]?.color || '#1F1B3A') : '#E2E8F0'}
                    strokeWidth={owner !== undefined ? (isLast ? 10 : 8) : 5}
                    strokeLinecap="round"
                    strokeDasharray={owner !== undefined ? undefined : '6 7'}
                  />
                </g>
              );
            })
          )}

          {/* Vertical edges */}
          {Array.from({ length: N }).map((_, r) =>
            Array.from({ length: N + 1 }).map((__, c) => {
              const key = makeEdgeKey('v', r, c);
              const owner = state.edges[key];
              const isLast = state.lastEdge === key;
              return (
                <g
                  key={key}
                  style={{ cursor: canAct && owner === undefined ? 'pointer' : 'default' }}
                  onClick={() => canAct && claimEdge(key)}
                >
                  <line
                    x1={pad + c * gap}
                    y1={pad + r * gap}
                    x2={pad + c * gap}
                    y2={pad + (r + 1) * gap}
                    stroke="transparent"
                    strokeWidth="22"
                  />
                  <line
                    x1={pad + c * gap}
                    y1={pad + r * gap + 6}
                    x2={pad + c * gap}
                    y2={pad + (r + 1) * gap - 6}
                    stroke={owner !== undefined ? (players[owner]?.color || '#1F1B3A') : '#E2E8F0'}
                    strokeWidth={owner !== undefined ? (isLast ? 10 : 8) : 5}
                    strokeLinecap="round"
                    strokeDasharray={owner !== undefined ? undefined : '6 7'}
                  />
                </g>
              );
            })
          )}

          {/* Dots */}
          {Array.from({ length: N + 1 }).map((_, r) =>
            Array.from({ length: N + 1 }).map((__, c) => (
              <circle
                key={`dot-${r}-${c}`}
                cx={pad + c * gap}
                cy={pad + r * gap}
                r="7.5"
                fill="#1F1B3A"
              />
            ))
          )}
        </svg>
      </div>

      {state.phase === 'finished' && (
        <WinnerOverlay
          title={`${players[state.winner]?.name || 'Winner'} Wins!`}
          subtitle="Dots & Boxes (Line-Dibba) Champion!"
          standings={standings}
          onPlayAgain={() => commit(createInitialDotsBoxesState(players))}
          onHome={onExit}
        />
      )}
    </div>
  );
}
