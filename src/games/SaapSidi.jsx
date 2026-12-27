import React, { useState, useEffect, useRef } from 'react';
import DiceCube from '../components/DiceCube';
import ParchiCharacter from '../components/ParchiCharacter';
import WinnerOverlay from '../components/WinnerOverlay';
import AdSlot from '../components/AdSlot';
import { sfx } from '../utils/sound';
import { launchConfetti } from '../utils/confetti';
import { showRewardedExtraLife } from '../utils/admob';

const SNAKE_THEMES = [
  { color: '#2F855A', belly: '#9AE6B4', spots: '#1C4532' },
  { color: '#C53030', belly: '#FEB2B2', spots: '#742A2A' },
  { color: '#6B46C1', belly: '#D6BCFA', spots: '#44337A' },
  { color: '#D97706', belly: '#FDE68A', spots: '#78350F' },
  { color: '#0F766E', belly: '#99F6E4', spots: '#134E4A' },
  { color: '#BE123C', belly: '#FECDD3', spots: '#881337' },
  { color: '#15803D', belly: '#BBF7D0', spots: '#14532D' },
  { color: '#B91C1C', belly: '#FCA5A5', spots: '#450A0A' },
];

export const DEFAULT_LAYOUT = {
  mapId: 101,
  ladders: [
    { from: 4, to: 25 },
    { from: 13, to: 46 },
    { from: 33, to: 49 },
    { from: 42, to: 63 },
    { from: 50, to: 69 },
    { from: 62, to: 81 },
    { from: 74, to: 92 },
  ],
  snakes: [
    { from: 27, to: 5, ...SNAKE_THEMES[0] },
    { from: 40, to: 3, ...SNAKE_THEMES[1] },
    { from: 43, to: 18, ...SNAKE_THEMES[2] },
    { from: 54, to: 31, ...SNAKE_THEMES[3] },
    { from: 66, to: 45, ...SNAKE_THEMES[4] },
    { from: 76, to: 58, ...SNAKE_THEMES[5] },
    { from: 89, to: 53, ...SNAKE_THEMES[6] },
    { from: 99, to: 41, ...SNAKE_THEMES[7] },
  ],
};

function randInt(min, max) {
  return min + Math.floor(Math.random() * (max - min + 1));
}

// Generates a brand-new balanced Saap Sidi map (zero overlaps, never blocks 1 or 100!)
// Stored inside gameState.layout so every phone in multiplayer renders the EXACT same map.
export function generateSaapSidiLayout() {
  const used = new Set([1, 100]);
  const ladders = [];
  const snakes = [];

  const ladderZones = [
    [3, 12, 16, 30],
    [13, 24, 34, 48],
    [25, 36, 46, 62],
    [37, 48, 56, 72],
    [49, 60, 68, 84],
    [61, 72, 78, 93],
    [73, 82, 86, 97],
  ];

  for (const [bMin, bMax, tMin, tMax] of ladderZones) {
    for (let attempt = 0; attempt < 30; attempt++) {
      const from = randInt(bMin, bMax);
      const to = randInt(tMin, tMax);
      const rowFrom = Math.floor((from - 1) / 10);
      const rowTo = Math.floor((to - 1) / 10);
      if (to > from + 8 && rowTo > rowFrom && !used.has(from) && !used.has(to)) {
        used.add(from);
        used.add(to);
        ladders.push({ from, to });
        break;
      }
    }
  }

  const snakeZones = [
    [22, 32, 3, 14],
    [33, 44, 6, 20],
    [45, 55, 16, 32],
    [56, 66, 26, 44],
    [67, 76, 36, 54],
    [77, 86, 44, 64],
    [87, 94, 52, 72],
    [95, 99, 40, 66],
  ];

  snakeZones.forEach(([hMin, hMax, tMin, tMax], i) => {
    for (let attempt = 0; attempt < 30; attempt++) {
      const from = randInt(hMin, hMax);
      const to = randInt(tMin, tMax);
      const rowFrom = Math.floor((from - 1) / 10);
      const rowTo = Math.floor((to - 1) / 10);
      if (from > to + 10 && rowFrom > rowTo && !used.has(from) && !used.has(to)) {
        used.add(from);
        used.add(to);
        snakes.push({ from, to, ...SNAKE_THEMES[i % SNAKE_THEMES.length] });
        break;
      }
    }
  });

  if (ladders.length < 5 || snakes.length < 6) return DEFAULT_LAYOUT;
  return {
    mapId: randInt(100, 999),
    ladders,
    snakes,
  };
}

const SEAT_COLORS = [
  { name: 'Red', main: '#E53935', light: '#FF8A80', dark: '#8E1714' },
  { name: 'Green', main: '#1FA35B', light: '#80E5AB', dark: '#0E5830' },
  { name: 'Yellow', main: '#F4B400', light: '#FFE57F', dark: '#9B6F00' },
  { name: 'Blue', main: '#2563EB', light: '#93C5FD', dark: '#133A8A' },
];

const CELL_PALETTE = ['#FFF8E7', '#FCE4B8', '#E3F6EC', '#E7F0FE', '#FDE8E8'];

function numToRowCol(num) {
  const zero = num - 1;
  const band = Math.floor(zero / 10);
  const offset = zero % 10;
  const row = 9 - band;
  const col = band % 2 === 0 ? offset : 9 - offset;
  return { row, col };
}

function numToSvgCenter(num) {
  const { row, col } = numToRowCol(num);
  return { x: col * 100 + 50, y: row * 100 + 50 };
}

function buildLadderSvg(ladder, idx) {
  const p1 = numToSvgCenter(ladder.from);
  const p2 = numToSvgCenter(ladder.to);
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const len = Math.hypot(dx, dy);
  const nx = -dy / len;
  const ny = dx / len;
  const halfW = 19;

  const x1a = p1.x + nx * halfW;
  const y1a = p1.y + ny * halfW;
  const x2a = p2.x + nx * halfW;
  const y2a = p2.y + ny * halfW;

  const x1b = p1.x - nx * halfW;
  const y1b = p1.y - ny * halfW;
  const x2b = p2.x - nx * halfW;
  const y2b = p2.y - ny * halfW;

  const rungCount = Math.max(4, Math.floor(len / 46));
  const rungs = [];
  for (let i = 1; i < rungCount; i++) {
    const t = i / rungCount;
    const rx = p1.x + dx * t;
    const ry = p1.y + dy * t;
    rungs.push(
      <line
        key={i}
        x1={rx + nx * (halfW - 2)}
        y1={ry + ny * (halfW - 2)}
        x2={rx - nx * (halfW - 2)}
        y2={ry - ny * (halfW - 2)}
        stroke="#A46B31"
        strokeWidth="9"
        strokeLinecap="round"
      />
    );
  }

  return (
    <g key={`lad-${idx}`} opacity="0.95">
      {/* Ground shadow */}
      <line x1={x1a + 5} y1={y1a + 6} x2={x2a + 5} y2={y2a + 6} stroke="rgba(0,0,0,0.22)" strokeWidth="12" strokeLinecap="round" />
      <line x1={x1b + 5} y1={y1b + 6} x2={x2b + 5} y2={y2b + 6} stroke="rgba(0,0,0,0.22)" strokeWidth="12" strokeLinecap="round" />
      {/* Rungs */}
      {rungs.map((r, i) => (
        <line
          key={`r-hl-${i}`}
          x1={r.props.x1}
          y1={r.props.y1}
          x2={r.props.x2}
          y2={r.props.y2}
          stroke="#6F431B"
          strokeWidth="12"
          strokeLinecap="round"
        />
      ))}
      {rungs}
      {/* Side rails */}
      <line x1={x1a} y1={y1a} x2={x2a} y2={y2a} stroke="#6E4118" strokeWidth="13" strokeLinecap="round" />
      <line x1={x1b} y1={y1b} x2={x2b} y2={y2b} stroke="#6E4118" strokeWidth="13" strokeLinecap="round" />
      <line x1={x1a} y1={y1a} x2={x2a} y2={y2a} stroke="#C68B4A" strokeWidth="6" strokeLinecap="round" />
      <line x1={x1b} y1={y1b} x2={x2b} y2={y2b} stroke="#C68B4A" strokeWidth="6" strokeLinecap="round" />
    </g>
  );
}

function buildSnakeSvg(snake, idx) {
  const head = numToSvgCenter(snake.from);
  const tail = numToSvgCenter(snake.to);
  const dx = tail.x - head.x;
  const dy = tail.y - head.y;
  const len = Math.hypot(dx, dy);
  const nx = -dy / len;
  const ny = dx / len;
  const amp = Math.min(72, Math.max(32, len * 0.16));
  const dir = idx % 2 === 0 ? 1 : -1;

  const c1x = head.x + dx * 0.3 + nx * amp * dir;
  const c1y = head.y + dy * 0.3 + ny * amp * dir;
  const c2x = head.x + dx * 0.68 - nx * amp * dir;
  const c2y = head.y + dy * 0.68 - ny * amp * dir;

  const pathD = `M ${head.x} ${head.y} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${tail.x} ${tail.y}`;

  // Head angle facing slightly away from neck
  const ang = Math.atan2(head.y - c1y, head.x - c1x) * (180 / Math.PI);

  return (
    <g key={`snk-${idx}`} opacity="0.96">
      {/* Shadow */}
      <path d={pathD} fill="none" stroke="rgba(0,0,0,0.22)" strokeWidth="32" strokeLinecap="round" transform="translate(5,7)" />
      {/* Dark outline */}
      <path d={pathD} fill="none" stroke={snake.spots} strokeWidth="30" strokeLinecap="round" />
      {/* Main colored body */}
      <path d={pathD} fill="none" stroke={snake.color} strokeWidth="23" strokeLinecap="round" />
      {/* Patterned belly dashes */}
      <path d={pathD} fill="none" stroke={snake.belly} strokeWidth="10" strokeDasharray="10 18" strokeLinecap="round" opacity="0.88" />
      {/* Snake Head */}
      <g transform={`translate(${head.x}, ${head.y}) rotate(${ang})`}>
        {/* Forked tongue */}
        <path d="M 16 0 L 32 0 M 32 0 L 39 -6 M 32 0 L 39 6" stroke="#EF4444" strokeWidth="3.2" fill="none" strokeLinecap="round" />
        {/* Head oval */}
        <ellipse cx="0" cy="0" rx="22" ry="17" fill={snake.color} stroke={snake.spots} strokeWidth="3.5" />
        {/* Expressive eyes */}
        <circle cx="8" cy="-7" r="5" fill="#FFFFFF" />
        <circle cx="8" cy="7" r="5" fill="#FFFFFF" />
        <circle cx="10" cy="-7" r="2.6" fill="#111827" />
        <circle cx="10" cy="7" r="2.6" fill="#111827" />
      </g>
    </g>
  );
}

// Realistic glossy 3D standing board-game pawn goti
function PawnGoti({ seatIdx, size = 34, isHopping = false }) {
  const c = SEAT_COLORS[seatIdx % 4];
  const gid = `pawn-grad-${seatIdx}`;
  return (
    <svg width={size} height={size * 1.15} viewBox="0 0 40 46" className={`realistic-pawn ${isHopping ? 'hopping' : ''}`}>
      <defs>
        <radialGradient id={gid} cx="35%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
          <stop offset="28%" stopColor={c.light} />
          <stop offset="68%" stopColor={c.main} />
          <stop offset="100%" stopColor={c.dark} />
        </radialGradient>
      </defs>
      {/* Ground shadow */}
      <ellipse cx="20" cy="41.5" rx="13" ry="3.8" fill="rgba(0,0,0,0.34)" />
      {/* Base rim */}
      <ellipse cx="20" cy="38.5" rx="12.5" ry="4.5" fill={c.dark} />
      <ellipse cx="20" cy="36.5" rx="12" ry="4" fill={`url(#${gid})`} />
      {/* Conical body */}
      <path d="M 10 36 L 15.5 18 L 24.5 18 L 30 36 Z" fill={`url(#${gid})`} stroke={c.dark} strokeWidth="0.9" />
      {/* Collar ring */}
      <ellipse cx="20" cy="18.2" rx="6.6" ry="2.2" fill={c.light} stroke={c.dark} strokeWidth="0.8" />
      {/* Shiny sphere head */}
      <circle cx="20" cy="10.8" r="8.2" fill={`url(#${gid})`} stroke={c.dark} strokeWidth="1" />
      {/* Specular gloss highlight */}
      <ellipse cx="16.8" cy="7.6" rx="2.7" ry="1.8" transform="rotate(-28 16.8 7.6)" fill="rgba(255,255,255,0.8)" />
    </svg>
  );
}

const SNL_TURN_SEC = 30;
const MAX_LIVES = 3;

export function createInitialSaapSidiState(players) {
  const layout = generateSaapSidiLayout();
  return {
    positions: players.map(() => 0), // 0 = start tray, 1..100 = board square
    lives: players.map(() => MAX_LIVES),
    eliminated: players.map(() => false),
    turn: 0,
    dice: null,
    phase: 'roll', // 'roll' | 'finished'
    winnerIdx: null,
    sixStreak: 0,
    recentMoves: [], // last 3 moves
    lastEffect: null, // { type: 'snake'|'ladder', from, to, seat }
    layout,
    message: `Map #${layout.mapId} ready! ${players[0]?.name || 'Player 1'} ki baari — Dice roll karein!`,
    seq: 1,
  };
}

export default function SaapSidi({
  players,
  mode,
  youId,
  remoteState,
  onSyncState,
  onGameFinish,
  onExit,
}) {
  const [state, setState] = useState(() => remoteState || createInitialSaapSidiState(players));
  const [rolling, setRolling] = useState(false);
  const [displayDice, setDisplayDice] = useState(1);
  const [animOverride, setAnimOverride] = useState(null); // { seat, pos }
  const [timeLeft, setTimeLeft] = useState(SNL_TURN_SEC);
  const spinInterval = useRef(null);
  const botTimer = useRef(null);
  const animTimerRef = useRef(null);
  const isAnimatingRef = useRef(false);
  const stateRef = useRef(state);
  stateRef.current = state;

  const activeLayout = state.layout?.ladders ? state.layout : DEFAULT_LAYOUT;
  const ladderMap = Object.fromEntries(activeLayout.ladders.map((l) => [l.from, l.to]));
  const snakeMap = Object.fromEntries(activeLayout.snakes.map((s) => [s.from, s.to]));

  const stopHopAnim = () => {
    if (animTimerRef.current) {
      clearTimeout(animTimerRef.current);
      animTimerRef.current = null;
    }
    isAnimatingRef.current = false;
    setAnimOverride(null);
  };

  const playPawnHop = (seat, fromPos, rollEndPos, specialTo, onDone) => {
    stopHopAnim();
    const hops = [];
    if (rollEndPos > fromPos && rollEndPos <= 100) {
      for (let p = fromPos + 1; p <= rollEndPos; p++) hops.push(p);
    }
    if (hops.length === 0) {
      onDone();
      return;
    }

    isAnimatingRef.current = true;
    let i = 0;
    const tick = () => {
      setAnimOverride({ seat, pos: hops[i] });
      sfx.tap();
      i += 1;
      if (i < hops.length) {
        animTimerRef.current = setTimeout(tick, 165);
      } else if (specialTo && specialTo !== rollEndPos) {
        // Pause on ladder base / snake head so the player clearly sees it, then jump!
        animTimerRef.current = setTimeout(() => {
          setAnimOverride({ seat, pos: specialTo });
          animTimerRef.current = setTimeout(() => {
            stopHopAnim();
            onDone();
          }, 260);
        }, 280);
      } else {
        animTimerRef.current = setTimeout(() => {
          stopHopAnim();
          onDone();
        }, 150);
      }
    };
    tick();
  };

  useEffect(() => {
    if (mode !== 'online' || !remoteState) return;
    const prev = stateRef.current;
    if ((remoteState.seq || 0) <= (prev?.seq || 0)) return;
    if (remoteState.dice) setDisplayDice(remoteState.dice);

    // Animate friend's pawn hopping smoothly on online peers too!
    let movedSeat = -1;
    let fromPos = 0;
    let toPos = 0;
    if (prev?.positions && remoteState?.positions && remoteState.layout?.mapId === prev.layout?.mapId) {
      for (let s = 0; s < players.length; s++) {
        if (remoteState.positions[s] !== prev.positions[s]) {
          movedSeat = s;
          fromPos = prev.positions[s] ?? 0;
          toPos = remoteState.positions[s] ?? 0;
          break;
        }
      }
    }

    if (movedSeat !== -1 && remoteState.dice && fromPos + remoteState.dice <= 100) {
      const fx = remoteState.lastEffect;
      const rollEnd = fromPos + remoteState.dice;
      const specialTo = fx && fx.seat === movedSeat ? fx.to : null;
      playPawnHop(movedSeat, fromPos, rollEnd, specialTo && specialTo !== rollEnd ? toPos : null, () => {
        setState(remoteState);
      });
    } else {
      stopHopAnim();
      setState(remoteState);
    }
  }, [remoteState]);

  useEffect(() => {
    return () => {
      if (spinInterval.current) clearInterval(spinInterval.current);
      if (botTimer.current) clearTimeout(botTimer.current);
      if (animTimerRef.current) clearTimeout(animTimerRef.current);
    };
  }, []);

  const currentPlayer = players[state.turn];
  const isMyTurn = mode === 'online' ? currentPlayer?.id === youId : !currentPlayer?.isBot;

  const commitState = (next) => {
    const stamped = { ...next, seq: (stateRef.current?.seq || 0) + 1 };
    stateRef.current = stamped;
    setState(stamped);
    if (mode === 'online' && onSyncState) onSyncState(stamped);
    if (stamped.winnerIdx !== null && stamped.phase === 'finished') {
      sfx.win();
      launchConfetti(60);
      if (onGameFinish) {
        onGameFinish(players[stamped.winnerIdx], 1000, 'saapsidi');
      }
    }
  };

  const handleRoll = () => {
    const cur = stateRef.current;
    if (cur.phase !== 'roll' || rolling || isAnimatingRef.current) return;
    if (mode === 'online' && players[cur.turn]?.id !== youId) return;

    setRolling(true);
    sfx.dice();

    if (spinInterval.current) clearInterval(spinInterval.current);
    let ticks = 0;
    spinInterval.current = setInterval(() => {
      ticks += 1;
      setDisplayDice(Math.floor(Math.random() * 6) + 1);
      if (ticks % 4 === 0) sfx.tap();
    }, 95);

    setTimeout(() => {
      if (spinInterval.current) {
        clearInterval(spinInterval.current);
        spinInterval.current = null;
      }

      const value = Math.floor(Math.random() * 6) + 1;
      setDisplayDice(value);
      setRolling(false);

      const snap = stateRef.current;
      const lay = snap.layout?.ladders ? snap.layout : DEFAULT_LAYOUT;
      const lMap = Object.fromEntries(lay.ladders.map((l) => [l.from, l.to]));
      const sMap = Object.fromEntries(lay.snakes.map((s) => [s.from, s.to]));

      const seat = snap.turn;
      const pName = players[seat]?.name || `Player ${seat + 1}`;
      const prevPos = snap.positions[seat];
      const positions = [...snap.positions];

      let rollEndPos = prevPos + value;
      let nextPos = rollEndPos;
      let moveLabel = '';
      let msg = '';
      let lastEffect = null;
      let specialTo = null;
      let endSfx = 'move';

      if (nextPos > 100) {
        rollEndPos = prevPos;
        nextPos = prevPos;
        moveLabel = `${pName}: Roll ${value} (${prevPos} par ruke)`;
        msg = `${pName} ko ${value} mila — 100 ke liye exact number chahiye!`;
        endSfx = 'wrong';
      } else {
        positions[seat] = nextPos;
        moveLabel = `${pName}: Roll ${value} → ${nextPos}`;
        msg = `${pName} ${prevPos} se ${nextPos} par pahunch gaye!`;

        if (lMap[nextPos]) {
          const top = lMap[nextPos];
          positions[seat] = top;
          specialTo = top;
          lastEffect = { type: 'ladder', from: nextPos, to: top, seat };
          moveLabel = `${pName}: Roll ${value} → ${nextPos} 🪜 ${top}!`;
          msg = `🪜 Waah! ${pName} seedhi se ${nextPos} → ${top} par chadh gaye!`;
          endSfx = 'correct';
        } else if (sMap[nextPos]) {
          const tail = sMap[nextPos];
          positions[seat] = tail;
          specialTo = tail;
          lastEffect = { type: 'snake', from: nextPos, to: tail, seat };
          moveLabel = `${pName}: Roll ${value} → ${nextPos} 🐍 ${tail}!`;
          msg = `🐍 Oh no! ${pName} ko ${nextPos} par saanp ne kaata → ${tail}!`;
          endSfx = 'capture';
        }
      }

      const won = positions[seat] === 100;
      const elim = snap.eliminated || players.map(() => false);
      const keepTurn = !won && !elim[seat] && value === 6 && snap.sixStreak < 2;
      let nextTurn = seat;
      if (!keepTurn && !won) {
        for (let step = 1; step <= players.length; step++) {
          const cand = (seat + step) % players.length;
          if (!elim[cand]) {
            nextTurn = cand;
            break;
          }
        }
      }
      const recentMoves = [moveLabel, ...(snap.recentMoves || [])].slice(0, 3);

      const nextState = {
        ...snap,
        positions,
        dice: value,
        lastEffect,
        recentMoves,
        turn: won ? seat : nextTurn,
        sixStreak: keepTurn ? snap.sixStreak + 1 : 0,
        phase: won ? 'finished' : 'roll',
        winnerIdx: won ? seat : null,
        message: won
          ? `🎉 ${pName} 100 par pahunch kar jeet gaye!`
          : keepTurn
            ? `${msg} 6 aaya — extra turn!`
            : `${msg} Ab ${players[nextTurn]?.name} ki baari.`,
      };

      playPawnHop(seat, prevPos, rollEndPos, specialTo, () => {
        if (endSfx === 'wrong') sfx.wrong();
        else if (endSfx === 'correct') sfx.correct();
        else if (endSfx === 'capture') sfx.capture();
        else sfx.move();
        commitState(nextState);
      });
    }, 1150);
  };

  // Reset 30s clock on every new turn / roll
  useEffect(() => {
    setTimeLeft(SNL_TURN_SEC);
  }, [state.turn, state.phase, state.seq]);

  // Tick 30s countdown while waiting for roll
  useEffect(() => {
    if (state.phase !== 'roll' || rolling || animOverride) return;
    const t = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(t);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [state.turn, state.phase, state.seq, rolling, animOverride]);

  // Timeout loses 1 life; 3 misses eliminates player (last standing wins!)
  useEffect(() => {
    if (state.phase !== 'roll' || timeLeft > 0 || rolling || animOverride) return;
    const seat = state.turn;
    const p = players[seat];
    if (!p || p.isBot) return;
    const canAct = mode === 'online' ? p.id === youId : true;
    if (!canAct) return;

    const snap = stateRef.current;
    const lives = [...(snap.lives || players.map(() => MAX_LIVES))];
    const eliminated = [...(snap.eliminated || players.map(() => false))];
    lives[seat] = Math.max(0, (lives[seat] ?? MAX_LIVES) - 1);
    const outNow = lives[seat] <= 0;
    if (outNow) eliminated[seat] = true;

    sfx.wrong();
    const activeIndices = players.map((_, idx) => idx).filter((idx) => !eliminated[idx]);
    if (activeIndices.length <= 1) {
      const winnerIdx = activeIndices[0] ?? seat;
      commitState({
        ...snap,
        lives,
        eliminated,
        phase: 'finished',
        winnerIdx,
        dice: null,
        message: `❌ ${p.name} 3 miss ke baad OUT! 🏆 ${players[winnerIdx]?.name} jeet gaye!`,
      });
      return;
    }

    let nextTurn = seat;
    for (let step = 1; step <= players.length; step++) {
      const cand = (seat + step) % players.length;
      if (!eliminated[cand]) {
        nextTurn = cand;
        break;
      }
    }
    const msg = outNow
      ? `❌ ${p.name} 3 baar time miss karke OUT ho gaye!`
      : `⏱ Time up! ${p.name} ki 1 life gayi (${lives[seat]}/${MAX_LIVES} baaki).`;
    commitState({
      ...snap,
      lives,
      eliminated,
      turn: nextTurn,
      dice: null,
      sixStreak: 0,
      phase: 'roll',
      message: `${msg} Ab ${players[nextTurn]?.name} ki baari.`,
    });
  }, [timeLeft, state.phase, rolling, animOverride]);

  const handleNewMap = () => {
    if (rolling || isAnimatingRef.current) return;
    if (mode === 'online' && players[0]?.id !== youId) return;
    stopHopAnim();
    sfx.chitFlip();
    commitState(createInitialSaapSidiState(players));
  };

  // Bot automation
  useEffect(() => {
    if (state.phase !== 'roll' || rolling || animOverride) return;
    if (!currentPlayer?.isBot) return;
    if (mode === 'online' && players[0]?.id !== youId) return;

    botTimer.current = setTimeout(() => {
      handleRoll();
    }, 700);
    return () => clearTimeout(botTimer.current);
  }, [state.turn, state.phase, rolling, animOverride, state.seq]);

  // Group players standing on each square (using live hop override)
  const playersByCell = new Map();
  players.forEach((p, idx) => {
    const isHopping = Boolean(animOverride && animOverride.seat === idx);
    const pos = isHopping ? animOverride.pos : (state.positions[idx] ?? 0);
    if (pos >= 1 && pos <= 100) {
      if (!playersByCell.has(pos)) playersByCell.set(pos, []);
      playersByCell.get(pos).push({ idx, isHopping });
    }
  });

  const waitingSeats = players
    .map((_p, idx) => idx)
    .filter((idx) => {
      const pos = animOverride && animOverride.seat === idx ? animOverride.pos : (state.positions[idx] ?? 0);
      return pos === 0;
    });

  const renderHearts = (seatIdx) => {
    const isOut = state.eliminated?.[seatIdx];
    if (isOut) return 'OUT ❌';
    const rem = state.lives?.[seatIdx] ?? MAX_LIVES;
    return `${'❤️'.repeat(rem)}${'🤍'.repeat(Math.max(0, MAX_LIVES - rem))}`;
  };

  const standings = players
    .map((p, idx) => ({
      ...p,
      score: state.positions[idx],
      isOut: Boolean(state.eliminated?.[idx]),
      scoreLabel: state.eliminated?.[idx] ? 'OUT (3 miss)' : `Square ${state.positions[idx]}/100`,
    }))
    .sort((a, b) => (a.isOut === b.isOut ? b.score - a.score : a.isOut ? 1 : -1));

  const shownDice = rolling ? displayDice : (state.dice || displayDice || 1);

  return (
    <div className="game-screen">
      <div className="game-topbar">
        <div
          className="turn-banner"
          style={{ background: SEAT_COLORS[state.turn % 4].main }}
        >
          <span>{currentPlayer?.name} ({SEAT_COLORS[state.turn % 4].name})</span>
        </div>
        {state.phase !== 'finished' && (
          <div className={`turn-timer-pill ${timeLeft <= 8 ? 'urgent' : ''}`}>
            ⏱ {timeLeft}s
          </div>
        )}
        <div className="status-toast">{state.message}</div>
        <button className="btn-ghost" onClick={onExit}>Exit</button>
      </div>

      <div className="ludo-layout">
        <div className="board-with-seats">
          {state.phase !== 'finished' && (
            <div className="turn-timer-track">
              <div
                className={`turn-timer-fill ${timeLeft <= 8 ? 'urgent' : ''}`}
                style={{ width: `${Math.max(0, (timeLeft / SNL_TURN_SEC) * 100)}%` }}
              />
            </div>
          )}

          <div className="snl-board-wrap">
            {/* Fixed 10×10 board */}
            <div className="snl-grid">
              {Array.from({ length: 10 }).map((_, r) =>
                Array.from({ length: 10 }).map((__, c) => {
                  const band = 9 - r;
                  const num = band % 2 === 0 ? band * 10 + c + 1 : band * 10 + (10 - c);
                  const bg = num === 100 ? '#FFE066' : num === 1 ? '#C7F9CC' : CELL_PALETTE[(num + r) % CELL_PALETTE.length];
                  const occupants = playersByCell.get(num) || [];
                  const isLadderBot = Boolean(ladderMap[num]);
                  const isSnakeHead = Boolean(snakeMap[num]);

                  return (
                    <div
                      key={num}
                      className={`snl-cell ${num === 100 ? 'snl-goal' : ''}`}
                      style={{ background: bg }}
                    >
                      <span
                        className="snl-num"
                        style={{
                          color: isSnakeHead ? '#B91C1C' : isLadderBot ? '#15803D' : '#3E3659',
                        }}
                      >
                        {num === 100 ? '🏆100' : num}
                      </span>

                      {occupants.length > 0 && (
                        <div className={`snl-pawns count-${occupants.length}`}>
                          {occupants.map(({ idx: seatIdx, isHopping }) => (
                            <PawnGoti
                              key={`${seatIdx}${isHopping ? `-p${num}` : ''}`}
                              seatIdx={seatIdx}
                              size={occupants.length === 1 ? 30 : 21}
                              isHopping={isHopping}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {/* Fixed deterministic SVG overlay — identical alignment on EVERY phone! */}
            <svg className="snl-overlay" viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMid meet">
              {activeLayout.ladders.map(buildLadderSvg)}
              {activeLayout.snakes.map(buildSnakeSvg)}
            </svg>
          </div>

          <div className="seated-bench-row">
            {(() => {
              const myIdx = mode === 'online' ? Math.max(0, players.findIndex((pl) => pl.id === youId)) : 0;
              const ordered = players.map((_, i) => (myIdx + i) % players.length);
              return ordered.map((idx) => {
                const p = players[idx];
                const isOut = Boolean(state.eliminated?.[idx]);
                const isTurn = !isOut && state.turn === idx && state.phase !== 'finished';
                const fx = state.lastEffect;
                let speech = null;
                let mood = null;
                if (isOut) {
                  speech = 'OUT ❌';
                  mood = 'sad';
                } else if (state.phase === 'finished' && state.winnerIdx === idx) {
                  speech = 'जीत गया! 🏆';
                  mood = 'happy';
                } else if (fx && fx.seat === idx && fx.type === 'ladder') {
                  speech = 'ऊपर! 🪜';
                  mood = 'happy';
                } else if (fx && fx.seat === idx && fx.type === 'snake') {
                  speech = 'ओह नो! 🐍';
                  mood = 'shock';
                } else if (isTurn && state.phase === 'roll') {
                  speech = rolling ? '🎲...' : 'मेरी बारी!';
                }
                return (
                  <ParchiCharacter
                    key={p.id}
                    seatIdx={idx}
                    name={idx === myIdx && mode === 'online' ? `${p.name} (Aap)` : p.name}
                    isBot={p.isBot}
                    accentColor={isOut ? '#94A3B8' : SEAT_COLORS[idx % 4].main}
                    subLabel={`${renderHearts(idx)} • ${state.positions[idx] === 0 ? 'Start' : `#${state.positions[idx]}`}`}
                    active={isTurn}
                    mood={mood}
                    speech={speech}
                    size="sm"
                    compactName
                  />
                );
              });
            })()}
          </div>

          {/* Start tray for pawns waiting outside square 1 */}
          <div className="snl-start-tray">
            <span className="snl-tray-label">Start:</span>
            {waitingSeats.length === 0 ? (
              <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--ink-soft)' }}>
                Sab gotiyan board par hain!
              </span>
            ) : (
              waitingSeats.map((seatIdx) => (
                <div key={seatIdx} className="snl-tray-item">
                  <PawnGoti seatIdx={seatIdx} size={24} />
                  <span>{players[seatIdx]?.name}</span>
                </div>
              ))
            )}
            <span style={{ marginLeft: 'auto', fontSize: '0.74rem', fontWeight: 900, color: '#6B5032' }}>
              Map #{activeLayout.mapId}
            </span>
          </div>
        </div>

        <div className="dice-panel">
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '0.82rem', fontWeight: 900, color: 'var(--ink-soft)', marginBottom: 10 }}>
              {rolling
                ? 'Dice ghum rahi hai…'
                : isMyTurn && state.phase === 'roll'
                  ? 'Tap Dice to Roll!'
                  : `${currentPlayer?.name} Turn`}
            </div>

            <DiceCube
              value={shownDice}
              rolling={rolling}
              disabled={!isMyTurn || state.phase !== 'roll' || rolling}
              onClick={handleRoll}
            />

            <div style={{ fontSize: '0.9rem', fontWeight: 900, marginTop: 10, color: 'var(--ink)' }}>
              {rolling ? 'Rolling…' : state.dice ? `Aaya: ${state.dice}` : 'Ready!'}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1.35fr 1fr', gap: 8 }}>
            <button
              className="btn-primary"
              style={{ width: '100%', padding: '12px 10px', fontSize: '0.92rem' }}
              disabled={!isMyTurn || state.phase !== 'roll' || rolling}
              onClick={handleRoll}
            >
              {rolling ? 'Rolling…' : !isMyTurn ? `${currentPlayer?.name}…` : 'Roll Dice'}
            </button>
            <button
              className="btn-ghost"
              style={{ width: '100%', justifyContent: 'center', padding: '12px 8px', fontSize: '0.82rem' }}
              disabled={rolling || (mode === 'online' && players[0]?.id !== youId)}
              onClick={handleNewMap}
              title="Naya random Saap Sidi map banayein"
            >
              🔀 New Map
            </button>
          </div>

          <div className="player-score-list">
            {players.map((p, idx) => {
              const isOut = Boolean(state.eliminated?.[idx]);
              return (
                <div key={p.id} className={`player-row ${state.turn === idx && !isOut ? 'active' : ''} ${isOut ? 'is-out' : ''}`}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <PawnGoti seatIdx={idx} size={20} />
                    <span>{p.name}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.78rem' }}>
                    <span>{renderHearts(idx)}</span>
                    {!p.isBot &&
                      state.phase !== 'finished' &&
                      (mode !== 'online' || p.id === youId) &&
                      ((state.lives?.[idx] ?? MAX_LIVES) < MAX_LIVES || isOut) && (
                        <button
                          type="button"
                          className="extra-life-btn"
                          onClick={async () => {
                            sfx.tap();
                            const res = await showRewardedExtraLife();
                            if (res.rewarded) {
                              const snap = stateRef.current;
                              const lives = [...(snap.lives || players.map(() => MAX_LIVES))];
                              const eliminated = [...(snap.eliminated || players.map(() => false))];
                              lives[idx] = Math.min(MAX_LIVES, (lives[idx] ?? 0) + 1);
                              eliminated[idx] = false;
                              sfx.correct();
                              commitState({
                                ...snap,
                                lives,
                                eliminated,
                                message: `🎁 Video complete! ${p.name} ko +1 Extra Life mil gayi!`,
                              });
                            } else if (res.reason === 'web') {
                              setState((prev) => ({
                                ...prev,
                                message: '🎬 Video dekh kar +1 Extra Life Android App (APK) mein milegi!',
                              }));
                            } else {
                              setState((prev) => ({
                                ...prev,
                                message: 'Video poori nahi hui — +1 Life ke liye video poori dekhein.',
                              }));
                            }
                          }}
                          title="Video dekh kar +1 Extra Life paayein"
                        >
                          🎬 +1
                        </button>
                      )}
                    <span style={{ color: SEAT_COLORS[idx % 4].dark }}>
                      {state.positions[idx] === 0 ? 'Start' : `#${state.positions[idx]}`}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="move-history-box">
            <div className="move-history-title">Last 3 Moves</div>
            {(state.recentMoves || []).length === 0 ? (
              <div className="move-history-empty">Abhi koi move nahi hua.</div>
            ) : (
              (state.recentMoves || []).slice(0, 3).map((mv, i) => (
                <div key={i} className="move-history-item">
                  <span>{i === 0 ? '•' : `${i + 1}.`}</span>
                  <span>{mv}</span>
                </div>
              ))
            )}
          </div>

          <div style={{ textAlign: 'center', fontSize: '0.75rem', fontWeight: 800, color: 'var(--ink-soft)' }}>
            🪜 Seedhi upar • 🐍 Saanp neeche • 6 par extra turn!
          </div>

          <AdSlot placement="footer" />
        </div>
      </div>

      {state.phase === 'finished' && state.winnerIdx !== null && (
        <WinnerOverlay
          title={`${players[state.winnerIdx]?.name} Jeet Gaya!`}
          subtitle="Saap Sidi Winner!"
          standings={standings}
          onPlayAgain={() => commitState(createInitialSaapSidiState(players))}
          onHome={onExit}
        />
      )}
    </div>
  );
}
