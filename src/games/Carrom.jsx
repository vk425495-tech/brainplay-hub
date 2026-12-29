import React, { useState, useEffect, useRef } from 'react';
import { RotateCcw } from 'lucide-react';
import WinnerOverlay from '../components/WinnerOverlay';
import { sfx } from '../utils/sound';
import { launchConfetti } from '../utils/confetti';

const SIZE = 480;
const POCKET_R = 23;
const COIN_R = 13;
const STRIKER_R = 16;
const MARGIN = 36;
const POCKETS = [
  { x: MARGIN + 8, y: MARGIN + 8 },
  { x: SIZE - MARGIN - 8, y: MARGIN + 8 },
  { x: MARGIN + 8, y: SIZE - MARGIN - 8 },
  { x: SIZE - MARGIN - 8, y: SIZE - MARGIN - 8 },
];

function baselineYForSeat(seat, totalPlayers) {
  if (totalPlayers === 2) return seat === 0 ? SIZE - 96 : 96;
  return seat % 2 === 0 ? SIZE - 96 : 96;
}

function initialPieces() {
  const cx = SIZE / 2;
  const cy = SIZE / 2;
  const pieces = [
    { id: 'queen', kind: 'queen', x: cx, y: cy, vx: 0, vy: 0, r: COIN_R, pocketed: false },
  ];
  for (let i = 0; i < 6; i++) {
    const ang = (i * Math.PI) / 3;
    pieces.push({
      id: `w${i}`,
      kind: i % 2 === 0 ? 'white' : 'black',
      x: cx + Math.cos(ang) * 28,
      y: cy + Math.sin(ang) * 28,
      vx: 0,
      vy: 0,
      r: COIN_R,
      pocketed: false,
    });
  }
  for (let i = 0; i < 6; i++) {
    const ang = (i * Math.PI) / 3 + Math.PI / 6;
    pieces.push({
      id: `b${i}`,
      kind: i % 2 === 0 ? 'black' : 'white',
      x: cx + Math.cos(ang) * 54,
      y: cy + Math.sin(ang) * 54,
      vx: 0,
      vy: 0,
      r: COIN_R,
      pocketed: false,
    });
  }
  return pieces;
}

export function createInitialCarromState(players) {
  return {
    pieces: initialPieces(),
    strikerX: SIZE / 2,
    strikerY: baselineYForSeat(0, players.length),
    scores: players.map(() => 0),
    turn: 0,
    phase: 'aim', // 'aim' | 'moving' | 'finished'
    winner: null,
    message: `${players[0]?.name || 'Player 1'}: striker ko drag & chhod kar shoot karo!`,
    seq: 1,
  };
}

export default function Carrom({
  players,
  mode,
  youId,
  remoteState,
  onSyncState,
  onGameFinish,
  onExit,
}) {
  const [state, setState] = useState(() => remoteState || createInitialCarromState(players));
  const [sliderX, setSliderX] = useState(SIZE / 2);
  const [dragAim, setDragAim] = useState(null); // { dx, dy }
  const canvasRef = useRef(null);
  const stateRef = useRef(state);
  const animRef = useRef(null);
  stateRef.current = state;

  useEffect(() => {
    if (mode !== 'online' || !remoteState) return;
    if ((remoteState.seq || 0) >= (stateRef.current.seq || 0)) {
      setState(remoteState);
      if (remoteState.phase === 'aim') {
        setSliderX(remoteState.strikerX ?? SIZE / 2);
      }
    }
  }, [remoteState, mode]);

  const mySeat = mode === 'online' ? Math.max(0, players.findIndex((p) => p.id === youId)) : null;

  const commit = (next) => {
    const prev = stateRef.current;
    const stamped = { ...next, seq: (prev.seq || 0) + 1 };
    stateRef.current = stamped;
    setState(stamped);
    if (mode === 'online' && onSyncState) onSyncState(stamped);
    if (stamped.phase === 'finished' && prev.phase !== 'finished' && onGameFinish) {
      sfx.win();
      launchConfetti(55);
      onGameFinish(players[stamped.winner], stamped.scores[stamped.winner] || 0, 'carrom');
    }
  };

  // Run physics simulation when a shot is fired
  const fireShot = (vx, vy, sx = sliderX) => {
    const cur = stateRef.current;
    if (cur.phase !== 'aim') return;
    sfx.dice();

    const sy = baselineYForSeat(cur.turn, players.length);
    const activeTurn = cur.turn;
    const simPieces = cur.pieces.map((p) => ({ ...p }));
    const striker = { id: 'striker', kind: 'striker', x: sx, y: sy, vx, vy, r: STRIKER_R, pocketed: false };
    const scores = [...cur.scores];
    let pocketedCount = 0;

    setDragAim(null);
    setState((p) => ({ ...p, phase: 'moving', message: 'Shot!' }));

    const allBodies = () => [...simPieces.filter((p) => !p.pocketed), striker];

    const step = () => {
      const bodies = allBodies();
      // Move & bounce off walls
      for (const b of bodies) {
        b.x += b.vx;
        b.y += b.vy;
        b.vx *= 0.978;
        b.vy *= 0.978;
        if (Math.hypot(b.vx, b.vy) < 0.14) {
          b.vx = 0;
          b.vy = 0;
        }

        const minX = MARGIN + b.r;
        const maxX = SIZE - MARGIN - b.r;
        if (b.x < minX) { b.x = minX; b.vx = -b.vx * 0.82; }
        if (b.x > maxX) { b.x = maxX; b.vx = -b.vx * 0.82; }
        if (b.y < minX) { b.y = minX; b.vy = -b.vy * 0.82; }
        if (b.y > maxX) { b.y = maxX; b.vy = -b.vy * 0.82; }
      }

      // Elastic circle collisions
      for (let i = 0; i < bodies.length; i++) {
        for (let j = i + 1; j < bodies.length; j++) {
          const a = bodies[i];
          const b = bodies[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dist = Math.hypot(dx, dy);
          const minD = a.r + b.r;
          if (dist > 0 && dist < minD) {
            const nx = dx / dist;
            const ny = dy / dist;
            const overlap = (minD - dist) / 2;
            a.x -= nx * overlap;
            a.y -= ny * overlap;
            b.x += nx * overlap;
            b.y += ny * overlap;

            const dvx = b.vx - a.vx;
            const dvy = b.vy - a.vy;
            const rel = dvx * nx + dvy * ny;
            if (rel < 0) {
              const imp = -1.86 * rel / 2;
              a.vx -= imp * nx;
              a.vy -= imp * ny;
              b.vx += imp * nx;
              b.vy += imp * ny;
            }
          }
        }
      }

      // Pocket detection
      for (const p of simPieces) {
        if (p.pocketed) continue;
        if (POCKETS.some((pk) => Math.hypot(p.x - pk.x, p.y - pk.y) < POCKET_R)) {
          p.pocketed = true;
          p.vx = 0;
          p.vy = 0;
          pocketedCount += 1;
          sfx.correct();
          scores[activeTurn] = (scores[activeTurn] || 0) + (p.kind === 'queen' ? 50 : p.kind === 'white' ? 20 : 10);
        }
      }

      drawBoard(simPieces, striker.x, striker.y, null);

      const moving = allBodies().some((b) => Math.abs(b.vx) > 0 || Math.abs(b.vy) > 0);
      if (moving) {
        animRef.current = requestAnimationFrame(step);
      } else {
        const left = simPieces.filter((p) => !p.pocketed).length;
        if (left === 0) {
          const maxSc = Math.max(...scores);
          const wIdx = scores.indexOf(maxSc);
          commit({
            ...cur,
            pieces: simPieces,
            scores,
            strikerX: SIZE / 2,
            strikerY: baselineYForSeat(activeTurn, players.length),
            winner: wIdx,
            phase: 'finished',
            message: `🏆 ${players[wIdx]?.name} ne Carrom jeet liya!`,
          });
          return;
        }
        const nextTurn = pocketedCount > 0 ? activeTurn : (activeTurn + 1) % players.length;
        const nextY = baselineYForSeat(nextTurn, players.length);
        setSliderX(SIZE / 2);
        commit({
          ...cur,
          pieces: simPieces,
          scores,
          turn: nextTurn,
          strikerX: SIZE / 2,
          strikerY: nextY,
          phase: 'aim',
          message: pocketedCount > 0
            ? `🎉 Coin pocket! ${players[activeTurn]?.name} ko extra turn!`
            : `${players[nextTurn]?.name} ki baari — aim & shoot!`,
        });
      }
    };

    animRef.current = requestAnimationFrame(step);
  };

  useEffect(() => {
    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, []);

  const drawBoard = (pieces, sx, sy, aim) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, SIZE, SIZE);

    // Outer wooden frame
    ctx.fillStyle = '#5B3418';
    ctx.fillRect(0, 0, SIZE, SIZE);

    // Playable smooth wood surface
    ctx.fillStyle = '#F7DFB3';
    ctx.fillRect(MARGIN, MARGIN, SIZE - MARGIN * 2, SIZE - MARGIN * 2);

    // Inner border
    ctx.strokeStyle = '#7C431C';
    ctx.lineWidth = 3;
    ctx.strokeRect(MARGIN + 1, MARGIN + 1, SIZE - MARGIN * 2 - 2, SIZE - MARGIN * 2 - 2);

    // Center circle
    ctx.beginPath();
    ctx.arc(SIZE / 2, SIZE / 2, 62, 0, Math.PI * 2);
    ctx.strokeStyle = '#B91C1C';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(SIZE / 2, SIZE / 2, 16, 0, Math.PI * 2);
    ctx.fillStyle = '#DC2626';
    ctx.fill();

    // Baselines
    [96, SIZE - 96].forEach((by) => {
      ctx.beginPath();
      ctx.moveTo(96, by);
      ctx.lineTo(SIZE - 96, by);
      ctx.strokeStyle = '#92400E';
      ctx.lineWidth = 2;
      ctx.stroke();

      [96, SIZE - 96].forEach((bx) => {
        ctx.beginPath();
        ctx.arc(bx, by, 9, 0, Math.PI * 2);
        ctx.fillStyle = '#DC2626';
        ctx.fill();
      });
    });

    // Pockets
    for (const pk of POCKETS) {
      ctx.beginPath();
      ctx.arc(pk.x, pk.y, POCKET_R, 0, Math.PI * 2);
      ctx.fillStyle = '#1E1B18';
      ctx.fill();
    }

    // Aim arrow
    if (aim && (Math.abs(aim.dx) > 4 || Math.abs(aim.dy) > 4)) {
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx - aim.dx * 1.4, sy - aim.dy * 1.4);
      ctx.strokeStyle = 'rgba(108, 59, 255, 0.85)';
      ctx.lineWidth = 4;
      ctx.setLineDash([7, 6]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Coins
    for (const p of pieces) {
      if (p.pocketed) continue;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = p.kind === 'queen' ? '#DC2626' : p.kind === 'white' ? '#FFFBEB' : '#1F2937';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = p.kind === 'white' ? '#B45309' : p.kind === 'queen' ? '#FEF08A' : '#6B7280';
      ctx.stroke();
    }

    // Striker
    ctx.beginPath();
    ctx.arc(sx, sy, STRIKER_R, 0, Math.PI * 2);
    ctx.fillStyle = '#6C3BFF';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();
  };

  useEffect(() => {
    const sy = baselineYForSeat(state.turn, players.length);
    drawBoard(state.pieces, state.phase === 'aim' ? sliderX : state.strikerX, sy, dragAim);
  }, [state.pieces, state.turn, state.phase, sliderX, dragAim]);

  const canAct =
    state.phase === 'aim' &&
    (mode === 'online' ? state.turn === mySeat : !players[state.turn]?.isBot);

  // Bot aims at nearest coin
  useEffect(() => {
    if (state.phase !== 'aim') return;
    if (!players[state.turn]?.isBot) return;
    if (mode === 'online' && players[0]?.id !== youId) return;

    const t = setTimeout(() => {
      const cur = stateRef.current;
      const alive = cur.pieces.filter((p) => !p.pocketed);
      if (!alive.length) return;
      const target = alive[Math.floor(Math.random() * alive.length)];
      const sx = Math.max(120, Math.min(SIZE - 120, target.x + (Math.random() - 0.5) * 35));
      const sy = baselineYForSeat(cur.turn, players.length);
      const dx = target.x - sx;
      const dy = target.y - sy;
      const len = Math.hypot(dx, dy) || 1;
      const power = 14 + Math.random() * 5;
      fireShot((dx / len) * power, (dy / len) * power, sx);
    }, 900);
    return () => clearTimeout(t);
  }, [state.phase, state.turn, state.seq]);

  const getCanvasPoint = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: ((clientX - rect.left) / rect.width) * SIZE,
      y: ((clientY - rect.top) / rect.height) * SIZE,
    };
  };

  const handlePointerDown = (e) => {
    if (!canAct) return;
    const pt = getCanvasPoint(e);
    const sy = baselineYForSeat(state.turn, players.length);
    setDragAim({ dx: pt.x - sliderX, dy: pt.y - sy });
  };

  const handlePointerMove = (e) => {
    if (!dragAim || !canAct) return;
    const pt = getCanvasPoint(e);
    const sy = baselineYForSeat(state.turn, players.length);
    setDragAim({ dx: pt.x - sliderX, dy: pt.y - sy });
  };

  const handlePointerUp = () => {
    if (!dragAim || !canAct) return;
    const mag = Math.hypot(dragAim.dx, dragAim.dy);
    if (mag < 12) {
      setDragAim(null);
      return;
    }
    const power = Math.min(20, Math.max(8, mag * 0.14));
    fireShot((-dragAim.dx / mag) * power, (-dragAim.dy / mag) * power, sliderX);
  };

  const leftCoins = state.pieces.filter((p) => !p.pocketed).length;
  const standings = players
    .map((p, i) => ({ ...p, score: state.scores[i] || 0, scoreLabel: `${state.scores[i] || 0} pts` }))
    .sort((a, b) => b.score - a.score);

  return (
    <div className="game-screen mg-wrap">
      <div className="mg-topbar">
        <div className="mg-title">🎯 Carrom ({leftCoins} coins left)</div>
        <button
          type="button"
          className="btn-ghost mg-sm-btn"
          onClick={() => commit(createInitialCarromState(players))}
        >
          <RotateCcw size={14} /> Reset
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
            <span className="mg-badge">{state.scores[idx] || 0} pts</span>
          </div>
        ))}
      </div>

      <div className="mg-status">{state.message}</div>

      <div className="carrom-canvas-wrap">
        <canvas
          ref={canvasRef}
          width={SIZE}
          height={SIZE}
          className="carrom-canvas"
          onMouseDown={handlePointerDown}
          onMouseMove={handlePointerMove}
          onMouseUp={handlePointerUp}
          onTouchStart={handlePointerDown}
          onTouchMove={handlePointerMove}
          onTouchEnd={handlePointerUp}
        />
      </div>

      {canAct && (
        <div className="carrom-slider-row">
          <span>Striker Position:</span>
          <input
            type="range"
            min={96}
            max={SIZE - 96}
            value={sliderX}
            onChange={(e) => setSliderX(Number(e.target.value))}
          />
        </div>
      )}

      {state.phase === 'finished' && (
        <WinnerOverlay
          title={`${players[state.winner]?.name || 'Winner'} Wins!`}
          subtitle="Carrom Board Champion!"
          standings={standings}
          onPlayAgain={() => commit(createInitialCarromState(players))}
          onHome={onExit}
        />
      )}
    </div>
  );
}
