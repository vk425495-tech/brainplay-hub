import React, { useState, useEffect, useRef } from 'react';
import { Undo2 } from 'lucide-react';
import DiceCube from '../components/DiceCube';
import ParchiCharacter from '../components/ParchiCharacter';
import WinnerOverlay from '../components/WinnerOverlay';
import AdSlot from '../components/AdSlot';
import { sfx } from '../utils/sound';
import { launchConfetti } from '../utils/confetti';
import { showRewardedExtraLife } from '../utils/admob';

// Exact 52-cell outer loop (row, col) around 15×15 cross Ludo board
const MAIN_PATH = [
  [6, 1], [6, 2], [6, 3], [6, 4], [6, 5],
  [5, 6], [4, 6], [3, 6], [2, 6], [1, 6], [0, 6],
  [0, 7],
  [0, 8], [1, 8], [2, 8], [3, 8], [4, 8], [5, 8],
  [6, 9], [6, 10], [6, 11], [6, 12], [6, 13], [6, 14],
  [7, 14],
  [8, 14], [8, 13], [8, 12], [8, 11], [8, 10], [8, 9],
  [9, 8], [10, 8], [11, 8], [12, 8], [13, 8], [14, 8],
  [14, 7],
  [14, 6], [13, 6], [12, 6], [11, 6], [10, 6], [9, 6],
  [8, 5], [8, 4], [8, 3], [8, 2], [8, 1], [8, 0],
  [7, 0],
  [6, 0],
];

const START_INDEX = [0, 13, 26, 39];
const SEAT_COLORS = ['#E53935', '#22A45D', '#F4B400', '#2563EB'];
const SEAT_DARK = ['#9E1B18', '#156B3B', '#B58300', '#163FA0'];
const SEAT_LIGHT = ['#FEE2E2', '#D1FAE5', '#FEF3C7', '#DBEAFE'];
const SEAT_NAMES = ['Red', 'Green', 'Yellow', 'Blue'];

const HOME_LANES = [
  [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5]], // Red
  [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7]], // Green
  [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9]], // Yellow
  [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7]], // Blue
];

const SAFE_INDICES = new Set([0, 8, 13, 21, 26, 34, 39, 47]);

// Ludo King layout: 2P sits diagonally opposite (Red vs Yellow), 3P uses Red/Green/Yellow
function boardSeatFor(playerIdx, totalPlayers) {
  if (totalPlayers === 2) return playerIdx === 0 ? 0 : 2;
  return playerIdx;
}

const LUDO_TURN_SEC = 30;
const MAX_LIVES = 3;

export function createInitialLudoState(players) {
  return {
    turn: 0,
    dice: null,
    lastDiceBySeat: players.map(() => null),
    lastRoll: null, // { seat, value, id }
    phase: 'roll', // 'roll' | 'move' | 'finished'
    tokens: players.map(() => [-1, -1, -1, -1]), // -1 yard, 0..50 main, 51..55 home lane, 56 finished
    scores: players.map(() => 0),
    lives: players.map(() => MAX_LIVES),
    eliminated: players.map(() => false),
    winnerIdx: null,
    message: `${players[0]?.name || 'Player 1'} ki baari — Dice roll karein!`,
    sixStreak: 0,
    history: [], // max 3 previous snapshots
    recentMoves: [], // max 3 latest move labels
    seq: 1,
  };
}

function tokenCoord(boardSeat, step) {
  if (step === -1) return null;
  if (step === 56) return [7, 7];
  if (step >= 51) {
    return HOME_LANES[boardSeat][step - 51];
  }
  const idx = (START_INDEX[boardSeat] + step) % 52;
  return MAIN_PATH[idx];
}

function canMoveToken(step, dice) {
  if (step === 56) return false;
  if (step === -1) return dice === 6;
  return step + dice <= 56;
}

export default function StudyLudo({
  players,
  mode,
  youId,
  remoteState,
  onSyncState,
  onGameFinish,
  onExit,
}) {
  const [state, setState] = useState(() => remoteState || createInitialLudoState(players));
  const [rolling, setRolling] = useState(false);
  const [displayDice, setDisplayDice] = useState(1);
  const [animOverride, setAnimOverride] = useState(null); // { seat, ti, step }
  const [timeLeft, setTimeLeft] = useState(LUDO_TURN_SEC);
  const [remoteRollSeat, setRemoteRollSeat] = useState(null); // highlights peer's corner dice on online roll
  const botTimer = useRef(null);
  const autoMoveTimer = useRef(null);
  const spinInterval = useRef(null);
  const animTimerRef = useRef(null);
  const remoteRollTimerRef = useRef(null);
  const isAnimatingRef = useRef(false);
  const justUndidRef = useRef(false);
  const stateRef = useRef(state);
  stateRef.current = state;

  const stopHopAnim = () => {
    if (animTimerRef.current) {
      clearTimeout(animTimerRef.current);
      animTimerRef.current = null;
    }
    isAnimatingRef.current = false;
    setAnimOverride(null);
  };

  const playHopSequence = (seat, ti, fromStep, toStep, onDone) => {
    stopHopAnim();
    const steps = [];
    if (fromStep === -1 && toStep === 0) {
      steps.push(0);
    } else if (toStep > fromStep) {
      for (let s = fromStep + 1; s <= toStep; s++) {
        steps.push(s);
      }
    }
    if (steps.length === 0) {
      onDone();
      return;
    }

    isAnimatingRef.current = true;
    let i = 0;
    const tick = () => {
      const s = steps[i];
      setAnimOverride({ seat, ti, step: s });
      sfx.tap();
      i += 1;
      if (i < steps.length) {
        animTimerRef.current = setTimeout(tick, 155);
      } else {
        animTimerRef.current = setTimeout(() => {
          stopHopAnim();
          onDone();
        }, 145);
      }
    };
    tick();
  };

  useEffect(() => {
    if (mode !== 'online' || !remoteState) return;
    const prev = stateRef.current;
    if ((remoteState.seq || 0) <= (prev?.seq || 0)) return;
    if (remoteState.dice) setDisplayDice(remoteState.dice);

    // Show peer's dice roll flash + sound immediately so everyone sees the exact number rolled!
    const prevRollId = prev?.lastRoll?.id || 0;
    const nextRoll = remoteState?.lastRoll;
    if (nextRoll && nextRoll.id && nextRoll.id !== prevRollId && players[nextRoll.seat]?.id !== youId) {
      setRemoteRollSeat(nextRoll.seat);
      sfx.dice();
      if (remoteRollTimerRef.current) clearTimeout(remoteRollTimerRef.current);
      remoteRollTimerRef.current = setTimeout(() => {
        setRemoteRollSeat(null);
      }, 650);
    }

    // Detect if a single token moved forward so online peers see the exact same hop animation!
    let moved = null;
    if (prev?.tokens && remoteState?.tokens) {
      for (let s = 0; s < players.length; s++) {
        for (let ti = 0; ti < 4; ti++) {
          const oldSt = prev.tokens[s]?.[ti];
          const newSt = remoteState.tokens[s]?.[ti];
          if (typeof oldSt === 'number' && typeof newSt === 'number' && newSt > oldSt) {
            moved = { seat: s, ti, oldSt, newSt };
            break;
          }
        }
        if (moved) break;
      }
    }

    if (moved) {
      playHopSequence(moved.seat, moved.ti, moved.oldSt, moved.newSt, () => {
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
      if (autoMoveTimer.current) clearTimeout(autoMoveTimer.current);
      if (animTimerRef.current) clearTimeout(animTimerRef.current);
      if (remoteRollTimerRef.current) clearTimeout(remoteRollTimerRef.current);
    };
  }, []);

  const commitState = (next) => {
    const stamped = { ...next, seq: (stateRef.current?.seq || 0) + 1 };
    stateRef.current = stamped;
    setState(stamped);
    if (mode === 'online' && onSyncState) onSyncState(stamped);
    if (stamped.winnerIdx !== null && stamped.phase === 'finished') {
      sfx.win();
      launchConfetti(60);
      if (onGameFinish) {
        onGameFinish(players[stamped.winnerIdx], stamped.scores[stamped.winnerIdx] + 500, 'ludo');
      }
    }
  };

  const currentPlayer = players[state.turn];
  const isMyTurn =
    mode === 'online'
      ? currentPlayer?.id === youId
      : !currentPlayer?.isBot;

  const getMovableTokens = (st = state) => {
    if (st.dice === null || st.phase !== 'move') return [];
    return st.tokens[st.turn]
      .map((step, i) => (canMoveToken(step, st.dice) ? i : -1))
      .filter((i) => i !== -1);
  };

  const advanceTurn = (baseState, keepTurn = false, extraMsg = '') => {
    const elim = baseState.eliminated || players.map(() => false);
    let nextTurn = baseState.turn;
    if (!keepTurn || elim[nextTurn]) {
      for (let step = 1; step <= players.length; step++) {
        const cand = (baseState.turn + step) % players.length;
        if (!elim[cand]) {
          nextTurn = cand;
          break;
        }
      }
    }
    const nextPlayer = players[nextTurn];
    return {
      ...baseState,
      turn: nextTurn,
      dice: null,
      phase: 'roll',
      sixStreak: keepTurn && !elim[baseState.turn] ? baseState.sixStreak : 0,
      message: extraMsg || `${nextPlayer.name} ki baari — Dice roll karein!`,
    };
  };

  // Reset 30s turn clock on every new turn / phase / roll
  useEffect(() => {
    setTimeLeft(LUDO_TURN_SEC);
  }, [state.turn, state.phase, state.seq]);

  // Tick 30s clock while active turn is waiting on a player
  useEffect(() => {
    if (state.phase === 'finished' || rolling || animOverride) return;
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

  // Deduct 1 life on 30s timeout; eliminate at 0 lives & end match if 1 player left
  useEffect(() => {
    if (state.phase === 'finished' || timeLeft > 0 || rolling || animOverride) return;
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

    const msg = outNow
      ? `❌ ${p.name} 3 baar time miss karke OUT ho gaye!`
      : `⏱ Time up! ${p.name} ki 1 life gayi (${lives[seat]}/${MAX_LIVES} baaki).`;
    commitState(advanceTurn({ ...snap, lives, eliminated, dice: null }, false, `${msg} Agli baari!`));
  }, [timeLeft, state.phase, rolling, animOverride]);

  const handleRoll = () => {
    const cur = stateRef.current;
    if (cur.phase !== 'roll' || rolling || isAnimatingRef.current) return;
    if (mode === 'online' && players[cur.turn]?.id !== youId) return;

    justUndidRef.current = false;
    setRolling(true);
    sfx.dice();

    // Realistic dice tumble cycling through random faces for ~1.15s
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
      const lastDiceBySeat = Array.isArray(snap.lastDiceBySeat)
        ? [...snap.lastDiceBySeat]
        : players.map(() => null);
      lastDiceBySeat[snap.turn] = value;
      const lastRoll = { seat: snap.turn, value, id: Date.now() };

      const movable = snap.tokens[snap.turn]
        .map((step, i) => (canMoveToken(step, value) ? i : -1))
        .filter((i) => i !== -1);

      if (movable.length === 0) {
        const next = advanceTurn(
          { ...snap, dice: value, lastDiceBySeat, lastRoll },
          value === 6 && snap.sixStreak < 2,
          `${players[snap.turn].name} ne ${value} roll kiya — koi goti move nahi ho sakti.`
        );
        commitState(next);
        return;
      }

      const uniqueSteps = new Set(movable.map((ti) => snap.tokens[snap.turn][ti]));
      const willAutoMove = movable.length === 1 || uniqueSteps.size === 1;

      commitState({
        ...snap,
        dice: value,
        lastDiceBySeat,
        lastRoll,
        phase: 'move',
        sixStreak: value === 6 ? snap.sixStreak + 1 : 0,
        message: willAutoMove
          ? `${players[snap.turn].name} ko ${value} mila — goti auto chal rahi hai…`
          : `${players[snap.turn].name} ko ${value} mila! Chamakti hui goti par tap karein.`,
      });
    }, 1150);
  };

  const handleMoveToken = (tokenIdx) => {
    const snap = stateRef.current;
    if (snap.phase !== 'move' || isAnimatingRef.current) return;
    if (mode === 'online' && players[snap.turn]?.id !== youId) return;
    const seat = snap.turn;
    const dice = snap.dice;
    const curStep = snap.tokens[seat][tokenIdx];
    if (!canMoveToken(curStep, dice)) return;

    justUndidRef.current = false;
    if (autoMoveTimer.current) {
      clearTimeout(autoMoveTimer.current);
      autoMoveTimer.current = null;
    }

    const tokens = snap.tokens.map((arr) => [...arr]);
    const scores = [...snap.scores];

    const newStep = curStep === -1 ? 0 : curStep + dice;
    tokens[seat][tokenIdx] = newStep;
    scores[seat] += curStep === -1 ? 20 : dice * 5;

    let extraTurn = dice === 6;
    const seatBoardIdx = boardSeatFor(seat, players.length);
    let msg = `${players[seat].name} ne goti chali!`;
    let moveLabel = `${players[seat].name} (${SEAT_NAMES[seatBoardIdx]}): Roll ${dice} → Goti #${tokenIdx + 1}`;
    let landingSfx = 'move';

    if (curStep === -1) {
      moveLabel = `${players[seat].name} (${SEAT_NAMES[seatBoardIdx]}): Roll 6 → Goti #${tokenIdx + 1} bahar nikli`;
    }

    if (newStep === 56) {
      scores[seat] += 200;
      extraTurn = true;
      msg = `🎉 ${players[seat].name} ki goti HOME pahunch gayi! Extra turn!`;
      moveLabel = `${players[seat].name} (${SEAT_NAMES[seatBoardIdx]}): Roll ${dice} → Goti #${tokenIdx + 1} HOME!`;
      landingSfx = 'correct';
    } else if (newStep < 51) {
      const globalIdx = (START_INDEX[seatBoardIdx] + newStep) % 52;
      if (!SAFE_INDICES.has(globalIdx)) {
        for (let other = 0; other < players.length; other++) {
          if (other === seat) continue;
          const otherBoardIdx = boardSeatFor(other, players.length);
          for (let ot = 0; ot < 4; ot++) {
            const os = tokens[other][ot];
            if (os >= 0 && os < 51) {
              const otherIdx = (START_INDEX[otherBoardIdx] + os) % 52;
              if (otherIdx === globalIdx) {
                tokens[other][ot] = -1;
                scores[seat] += 120;
                extraTurn = true;
                msg = `💥 ${players[seat].name} ne ${players[other].name} ki goti kaat di! Extra turn!`;
                moveLabel = `${players[seat].name}: Roll ${dice} → ${players[other].name} ki goti kaati!`;
                landingSfx = 'capture';
              }
            }
          }
        }
      }
    }

    const recentMoves = [moveLabel, ...(snap.recentMoves || [])].slice(0, 3);
    const shouldSaveSnapshot = mode !== 'bot' || !players[seat]?.isBot;
    const history = shouldSaveSnapshot
      ? [
          ...(snap.history || []),
          {
            turn: snap.turn,
            dice: snap.dice,
            phase: snap.phase,
            tokens: snap.tokens.map((arr) => [...arr]),
            scores: [...snap.scores],
            winnerIdx: snap.winnerIdx,
            sixStreak: snap.sixStreak,
            recentMoves: [...(snap.recentMoves || [])],
          },
        ].slice(-3)
      : [...(snap.history || [])];

    const won = tokens[seat].every((s) => s === 56);
    const nextState = {
      ...snap,
      tokens,
      scores,
      history,
      recentMoves,
      message: msg,
      winnerIdx: won ? seat : null,
      phase: won ? 'finished' : 'roll',
      dice: null,
    };

    playHopSequence(seat, tokenIdx, curStep, newStep, () => {
      if (landingSfx === 'correct') sfx.correct();
      else if (landingSfx === 'capture') sfx.capture();
      else sfx.move();

      if (won) {
        commitState(nextState);
        return;
      }

      if (extraTurn && snap.sixStreak >= 3) extraTurn = false;
      commitState(advanceTurn(nextState, extraTurn, extraTurn ? `${msg} Ab phir se dice roll karein!` : ''));
    });
  };

  const handleUndo = () => {
    const history = state.history || [];
    if (history.length === 0) return;
    stopHopAnim();
    if (botTimer.current) {
      clearTimeout(botTimer.current);
      botTimer.current = null;
    }
    if (autoMoveTimer.current) {
      clearTimeout(autoMoveTimer.current);
      autoMoveTimer.current = null;
    }
    if (spinInterval.current) {
      clearInterval(spinInterval.current);
      spinInterval.current = null;
    }
    setRolling(false);
    justUndidRef.current = true;
    sfx.tap();
    const prev = history[history.length - 1];
    const remaining = history.slice(0, -1);
    if (prev.dice) setDisplayDice(prev.dice);
    commitState({
      ...state,
      ...prev,
      history: remaining,
      message: `↩️ Pichle move par wapas aa gaye! ${players[prev.turn]?.name} apni goti dubara chal sakte hain (${remaining.length}/3 back baaki).`,
    });
  };

  // Auto-move when a human player has only 1 legal move (or all movable gotis are at the exact same square, e.g. all locked in yard on a 6)
  useEffect(() => {
    if (state.phase !== 'move' || rolling || animOverride || justUndidRef.current) return;
    const p = players[state.turn];
    if (!p || p.isBot) return;
    if (mode === 'online' && p.id !== youId) return;

    const movable = getMovableTokens(state);
    if (movable.length === 0) return;
    const uniqueSteps = new Set(movable.map((ti) => state.tokens[state.turn][ti]));
    if (movable.length === 1 || uniqueSteps.size === 1) {
      autoMoveTimer.current = setTimeout(() => {
        handleMoveToken(movable[0]);
      }, 420);
      return () => clearTimeout(autoMoveTimer.current);
    }
  }, [state.turn, state.phase, state.dice, state.seq, rolling, animOverride]);

  // Bot automation
  useEffect(() => {
    if (state.phase === 'finished' || rolling || animOverride) return;
    const p = players[state.turn];
    const shouldBotAct = p?.isBot && (mode !== 'online' || players[0]?.id === youId);
    if (!shouldBotAct) return;

    botTimer.current = setTimeout(() => {
      if (state.phase === 'roll') {
        handleRoll();
      } else if (state.phase === 'move') {
        const movable = getMovableTokens();
        if (movable.length === 0) return;
        let best = movable[0];
        let bestScore = -999;
        movable.forEach((ti) => {
          const step = state.tokens[state.turn][ti];
          let sc = step === -1 ? 45 : step;
          if (step >= 0 && step + state.dice === 56) sc += 200;
          if (step >= 0 && step + state.dice < 51) {
            const myB = boardSeatFor(state.turn, players.length);
            const destIdx = (START_INDEX[myB] + step + state.dice) % 52;
            if (!SAFE_INDICES.has(destIdx)) {
              for (let other = 0; other < players.length; other++) {
                if (other === state.turn) continue;
                const ob = boardSeatFor(other, players.length);
                state.tokens[other].forEach((os) => {
                  if (os >= 0 && os < 51 && (START_INDEX[ob] + os) % 52 === destIdx) {
                    sc += 100;
                  }
                });
              }
            }
          }
          if (sc > bestScore) {
            bestScore = sc;
            best = ti;
          }
        });
        handleMoveToken(best);
      }
    }, 620);

    return () => clearTimeout(botTimer.current);
  }, [state.turn, state.phase, state.dice, state.seq, rolling, animOverride]);

  // Build map of tokens per cell (row, col) with live hop override
  const cellTokens = new Map();
  players.forEach((_p, seat) => {
    const bSeat = boardSeatFor(seat, players.length);
    state.tokens[seat].forEach((rawStep, ti) => {
      const isHopping = Boolean(animOverride && animOverride.seat === seat && animOverride.ti === ti);
      const step = isHopping ? animOverride.step : rawStep;
      if (step === -1) return;
      const coord = tokenCoord(bSeat, step);
      if (!coord) return;
      const key = `${coord[0]},${coord[1]}`;
      if (!cellTokens.has(key)) cellTokens.set(key, []);
      cellTokens.get(key).push({ seat, bSeat, ti, isHopping });
    });
  });

  const movableList = animOverride ? [] : getMovableTokens();

  const renderGoti = (seat, bSeat, ti, isMovable, isStack = false, isHopping = false) => (
    <button
      key={`${seat}-${ti}${isHopping ? `-h${animOverride.step}` : ''}`}
      type="button"
      className={`classic-goti ${isStack ? 'stack' : ''} ${isMovable ? 'movable' : ''} ${isHopping ? 'hopping' : ''}`}
      style={{
        background: `radial-gradient(circle at 32% 28%, #FFFFFF 0%, ${SEAT_COLORS[bSeat]} 28%, ${SEAT_DARK[bSeat]} 100%)`,
      }}
      onClick={() => isMovable && !isAnimatingRef.current && handleMoveToken(ti)}
      aria-label={`${SEAT_NAMES[bSeat]} goti ${ti + 1}`}
    >
      <span className="goti-inner" />
    </button>
  );

  // Ludo King perspective: rotate board visually so YOUR seat ALWAYS sits at Bottom-Left (corner 3)
  const myPlayerIdx = mode === 'online' ? Math.max(0, players.findIndex((p) => p.id === youId)) : 0;
  const myBoardSeat = boardSeatFor(myPlayerIdx, players.length);
  const rotSteps = (3 - myBoardSeat + 4) % 4;

  const rotateCoord = (r, c) => {
    let nr = r;
    let nc = c;
    for (let i = 0; i < rotSteps; i++) {
      const tmp = nr;
      nr = nc;
      nc = 14 - tmp;
    }
    return [nr, nc];
  };
  const visualCornerFor = (bSeat) => (bSeat + rotSteps) % 4;
  const bSeatAtVisualCorner = (vCorner) => (vCorner - rotSteps + 4) % 4;

  const renderGridCell = (r, c) => {
    if (r < 6 && c < 6) return null;
    if (r < 6 && c >= 9) return null;
    if (r >= 9 && c >= 9) return null;
    if (r >= 9 && c < 6) return null;
    if (r >= 6 && r <= 8 && c >= 6 && c <= 8) return null;

    let bg = '#FFFFFF';
    let icon = null;

    HOME_LANES.forEach((lane, bSeat) => {
      if (lane.some(([lr, lc]) => lr === r && lc === c)) {
        bg = SEAT_LIGHT[bSeat];
      }
    });

    const pathIdx = MAIN_PATH.findIndex(([pr, pc]) => pr === r && pc === c);
    if (pathIdx !== -1) {
      const startSeat = START_INDEX.indexOf(pathIdx);
      if (startSeat !== -1) {
        bg = SEAT_COLORS[startSeat];
        icon = '★';
      } else if (SAFE_INDICES.has(pathIdx)) {
        bg = '#FFF8DB';
        icon = '⭐';
      }
    }

    const toks = cellTokens.get(`${r},${c}`) || [];
    const [vr, vc] = rotateCoord(r, c);

    return (
      <div
        key={`${r}-${c}`}
        className="ludo-cell"
        style={{ background: bg, gridRow: vr + 1, gridColumn: vc + 1 }}
      >
        {toks.length === 0 && icon && (
          <span style={{ fontSize: '0.78em', opacity: 0.78, color: '#fff', textShadow: '0 1px 2px rgba(0,0,0,0.25)' }}>
            {icon}
          </span>
        )}
        {toks.map(({ seat, bSeat, ti, isHopping }) => {
          const isMovable = isMyTurn && state.phase === 'move' && seat === state.turn && movableList.includes(ti);
          return renderGoti(seat, bSeat, ti, isMovable, toks.length > 1, isHopping);
        })}
      </div>
    );
  };

  const renderYard = (bSeat) => {
    const vCorner = visualCornerFor(bSeat);
    const pos = [
      { gridRow: '1 / 7', gridColumn: '1 / 7' },
      { gridRow: '1 / 7', gridColumn: '10 / 16' },
      { gridRow: '10 / 16', gridColumn: '10 / 16' },
      { gridRow: '10 / 16', gridColumn: '1 / 7' },
    ][vCorner];
    const ownerIdx = players.findIndex((_p, idx) => boardSeatFor(idx, players.length) === bSeat);
    const active = ownerIdx !== -1;

    return (
      <div
        key={`yard-${bSeat}`}
        className="ludo-yard"
        style={{
          ...pos,
          background: active ? SEAT_COLORS[bSeat] : '#E2E0EC',
          opacity: active ? 1 : 0.38,
        }}
      >
        {[0, 1, 2, 3].map((ti) => {
          const isHopping = Boolean(animOverride && animOverride.seat === ownerIdx && animOverride.ti === ti);
          const effectiveStep = isHopping ? animOverride.step : (active ? state.tokens[ownerIdx][ti] : null);
          const inYard = active && effectiveStep === -1;
          const isMovable = inYard && isMyTurn && state.phase === 'move' && ownerIdx === state.turn && movableList.includes(ti);
          return (
            <div key={ti} className="ludo-yard-spot">
              {inYard && renderGoti(ownerIdx, bSeat, ti, isMovable, false, false)}
            </div>
          );
        })}
      </div>
    );
  };

  const renderHearts = (seatIdx) => {
    const isOut = state.eliminated?.[seatIdx];
    if (isOut) return 'OUT ❌';
    const rem = state.lives?.[seatIdx] ?? MAX_LIVES;
    return `${'❤️'.repeat(rem)}${'🤍'.repeat(Math.max(0, MAX_LIVES - rem))}`;
  };

  const renderCornerSeat = (vCorner) => {
    const bSeat = bSeatAtVisualCorner(vCorner);
    const pIdx = players.findIndex((_p, idx) => boardSeatFor(idx, players.length) === bSeat);
    if (pIdx === -1) return <div key={vCorner} className="seat-empty-slot" />;
    const p = players[pIdx];
    const isOut = Boolean(state.eliminated?.[pIdx]);
    const isTurn = !isOut && state.turn === pIdx && state.phase !== 'finished';
    const isLeftSide = vCorner === 0 || vCorner === 3;
    const homeCnt = state.tokens[pIdx].filter((s) => s === 56).length;

    const mySeatRolling = rolling && state.turn === pIdx;
    const peerRollFlash = remoteRollSeat === pIdx;
    const seatLastDice = state.lastDiceBySeat?.[pIdx] ?? null;
    const seatDiceVal = mySeatRolling
      ? displayDice
      : (isTurn && state.dice ? state.dice : (seatLastDice || 1));
    const canTapThisDice = isTurn && isMyTurn && state.phase === 'roll' && !rolling && !animOverride;

    let speech = null;
    let mood = null;
    if (isOut) {
      speech = 'OUT ❌';
      mood = 'sad';
    } else if (state.phase === 'finished' && state.winnerIdx === pIdx) {
      speech = 'जीत गया! 🏆';
      mood = 'happy';
    } else if (isTurn && state.dice === 6 && state.phase === 'move') {
      speech = 'छक्का! 🔥';
      mood = 'happy';
    } else if (peerRollFlash && seatLastDice) {
      speech = `आया: ${seatLastDice}!`;
    } else if (isTurn && state.phase === 'roll' && !mySeatRolling) {
      speech = canTapThisDice ? 'टैप करें!' : 'मेरी बारी!';
    }

    const avatarEl = (
      <ParchiCharacter
        seatIdx={pIdx}
        name={pIdx === myPlayerIdx && mode === 'online' ? `${p.name} (Aap)` : p.name}
        isBot={p.isBot}
        accentColor={isOut ? '#94A3B8' : SEAT_COLORS[bSeat]}
        subLabel={`${renderHearts(pIdx)} • ${homeCnt}/4`}
        active={isTurn}
        mood={mood}
        speech={speech}
        size="sm"
        compactName
      />
    );

    const diceBoxEl = (
      <div
        className={`seat-dice-box ${isTurn ? 'active' : ''} ${canTapThisDice ? 'tap-ready' : ''} ${peerRollFlash ? 'just-rolled' : ''}`}
        style={{ '--seat-accent': SEAT_COLORS[bSeat] }}
      >
        <DiceCube
          size="sm"
          value={seatDiceVal}
          rolling={mySeatRolling || peerRollFlash}
          disabled={!canTapThisDice}
          onClick={handleRoll}
        />
        <div className="seat-dice-label">
          {mySeatRolling
            ? '…'
            : canTapThisDice
              ? 'TAP'
              : seatLastDice
                ? `${seatLastDice}`
                : '—'}
        </div>
      </div>
    );

    return (
      <div
        key={p.id}
        className={`corner-seat-wrap ${isLeftSide ? 'left' : 'right'}`}
      >
        {isLeftSide ? (
          <>
            {avatarEl}
            {diceBoxEl}
          </>
        ) : (
          <>
            {diceBoxEl}
            {avatarEl}
          </>
        )}
      </div>
    );
  };

  const standings = [...players]
    .map((p, idx) => ({
      ...p,
      score: state.scores[idx],
      isOut: Boolean(state.eliminated?.[idx]),
      homeCount: state.tokens[idx].filter((s) => s === 56).length,
      scoreLabel: state.eliminated?.[idx]
        ? 'OUT (3 miss)'
        : `${state.tokens[idx].filter((s) => s === 56).length}/4 home • ${state.scores[idx]} pts`,
    }))
    .sort((a, b) => (a.isOut === b.isOut ? b.homeCount - a.homeCount || b.score - a.score : a.isOut ? 1 : -1));

  return (
    <div className="game-screen">
      <div className="game-topbar">
        <div className="turn-banner" style={{ background: SEAT_COLORS[boardSeatFor(state.turn, players.length)] }}>
          <span>{currentPlayer?.name} ({SEAT_NAMES[boardSeatFor(state.turn, players.length)]})</span>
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
          <div className="board-seat-corners top">
            {[0, 1].map(renderCornerSeat)}
          </div>

          {state.phase !== 'finished' && (
            <div className="turn-timer-track">
              <div
                className={`turn-timer-fill ${timeLeft <= 8 ? 'urgent' : ''}`}
                style={{ width: `${Math.max(0, (timeLeft / LUDO_TURN_SEC) * 100)}%` }}
              />
            </div>
          )}

          <div className="ludo-board-wrap">
            <div className="ludo-grid">
              {[0, 1, 2, 3].map(renderYard)}
              <div className="ludo-center" style={{ gridRow: '7 / 10', gridColumn: '7 / 10' }}>
                🏠
              </div>
              {Array.from({ length: 15 }).map((_, r) =>
                Array.from({ length: 15 }).map((__, c) => renderGridCell(r, c))
              )}
            </div>
          </div>

          <div className="board-seat-corners bottom">
            {[3, 2].map(renderCornerSeat)}
          </div>
        </div>

        <div className="dice-panel">
          <div style={{ textAlign: 'center', fontSize: '0.84rem', fontWeight: 900, color: 'var(--ink-soft)' }}>
            🎲 Har player ki apni dice uske seat par hai!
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
              style={{ width: '100%', justifyContent: 'center', padding: '12px 10px', fontSize: '0.86rem' }}
              disabled={(state.history || []).length === 0 || rolling}
              onClick={handleUndo}
              title="Pichle 3 move tak wapas jayein"
            >
              <Undo2 size={16} /> Back ({(state.history || []).length}/3)
            </button>
          </div>

          <div className="player-score-list">
            {players.map((p, idx) => {
              const bSeat = boardSeatFor(idx, players.length);
              const isOut = Boolean(state.eliminated?.[idx]);
              return (
                <div key={p.id} className={`player-row ${state.turn === idx && !isOut ? 'active' : ''} ${isOut ? 'is-out' : ''}`}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span
                      style={{
                        width: 16,
                        height: 16,
                        borderRadius: '50%',
                        background: `radial-gradient(circle at 32% 28%, #fff 0%, ${SEAT_COLORS[bSeat]} 35%, ${SEAT_DARK[bSeat]} 100%)`,
                        display: 'inline-block',
                        border: '1.5px solid #fff',
                        boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
                      }}
                    />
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
                    <span style={{ color: SEAT_DARK[bSeat] }}>
                      {state.tokens[idx].filter((s) => s === 56).length}/4
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="move-history-box">
            <div className="move-history-title">↩ Last 3 Moves</div>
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

          <div style={{ textAlign: 'center', fontSize: '0.76rem', fontWeight: 800, color: 'var(--ink-soft)' }}>
            ⭐ Safe Star • 6 aane par goti bahar &amp; extra turn!
          </div>

          <AdSlot placement="footer" />
        </div>
      </div>

      {state.phase === 'finished' && state.winnerIdx !== null && (
        <WinnerOverlay
          title={`${players[state.winnerIdx]?.name} Jeet Gaya!`}
          subtitle="Classic Ludo Winner!"
          standings={standings}
          onPlayAgain={() => commitState(createInitialLudoState(players))}
          onHome={onExit}
        />
      )}
    </div>
  );
}
