import React, { useState, useEffect, useRef } from 'react';
import { Volume2, Pencil, RotateCcw } from 'lucide-react';
import ParchiCharacter from '../components/ParchiCharacter';
import WinnerOverlay from '../components/WinnerOverlay';
import AdSlot from '../components/AdSlot';
import { sfx } from '../utils/sound';
import { speakHindi, stopSpeaking, isSpeaking, detectGenderFromName } from '../utils/voice';
import { launchConfetti } from '../utils/confetti';

const ROLES = [
  { id: 'raja', label: 'Raja', hindi: 'राजा', pts: 1000, stamp: '#9A6B00', border: '#C99A2E', icon: '♛' },
  { id: 'mantri', label: 'Mantri', hindi: 'मंत्री', pts: 800, stamp: '#1E4E79', border: '#3B6E9C', icon: '✦' },
  { id: 'sipahi', label: 'Sipahi', hindi: 'सिपाही', pts: 500, stamp: '#2D6A4F', border: '#40916C', icon: '⛨' },
  { id: 'chor', label: 'Chor', hindi: 'चोर', pts: 0, stamp: '#9B2226', border: '#AE2012', icon: '✖' },
];

const SCATTER_ANGLES = [-4, 3.5, -3, 4.5];

function roleMeta(id) {
  return ROLES.find((r) => r.id === id) || ROLES[0];
}

function shuffledRoles() {
  const arr = ['raja', 'mantri', 'sipahi', 'chor'];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function createInitialParchi4State(players, totalRounds = 10) {
  return {
    roles: shuffledRoles(),
    revealed: [false, false, false, false],
    scores: [0, 0, 0, 0],
    roundHistory: [],
    phase: 'pick', // 'pick' | 'guess' | 'result' | 'finished'
    round: 1,
    totalRounds,
    mantriGuess: null,
    caught: null,
    tossId: 1,
    message: '4 parchiyan bench par giri hain — apni parchi tap karke chupke se dekhein!',
    seq: 1,
  };
}

export default function Parchi4({
  players: initialPlayers,
  mode,
  youId,
  remoteState,
  onSyncState,
  onGameFinish,
  onExit,
}) {
  const [localNames, setLocalNames] = useState(() => initialPlayers.map((p) => p.name));
  const [editingNames, setEditingNames] = useState(false);
  const [state, setState] = useState(() => remoteState || createInitialParchi4State(initialPlayers, 10));
  const [tossing, setTossing] = useState(true);
  const [localPeekSeat, setLocalPeekSeat] = useState(null);

  const stateRef = useRef(state);
  const lastSpokenRoundRef = useRef({ guess: 0, result: 0 });
  const guessSpeechDoneRef = useRef(0);
  const tableGridRef = useRef(null);
  const seatRefs = useRef([]);
  const [handLine, setHandLine] = useState(null);
  stateRef.current = state;

  // Ensure exactly 4 players always exist even if remote sync temporarily has fewer
  const safePlayers = Array.from({ length: 4 }, (_, i) => {
    const p = initialPlayers[i] || {
      id: `bot_pad_${i}`,
      name: `Bot ${i + 1}`,
      avatar: '🤖',
      color: '#6C3BFF',
      isBot: true,
      seat: i,
    };
    return {
      ...p,
      name: mode === 'online' ? p.name : (localNames[i]?.trim() || p.name),
    };
  });

  // Merge incoming remoteState safely without dropping simultaneous chit reveals in the same round!
  useEffect(() => {
    if (mode !== 'online' || !remoteState) return;
    setState((prev) => {
      if (!prev) return remoteState;
      if (remoteState.round > prev.round || remoteState.tossId > prev.tossId) {
        return remoteState;
      }
      if (remoteState.round === prev.round && remoteState.phase === 'pick' && prev.phase === 'pick') {
        const mergedRevealed = prev.revealed.map((val, idx) => Boolean(val || remoteState.revealed?.[idx]));
        const allPicked = mergedRevealed.every(Boolean);
        if (allPicked || remoteState.seq > prev.seq) {
          const pRoles = Array.isArray(remoteState.roles) ? remoteState.roles : prev.roles;
          const rSeat = Math.max(0, pRoles.indexOf('raja'));
          const mSeat = Math.max(0, pRoles.indexOf('mantri'));
          return {
            ...remoteState,
            revealed: mergedRevealed,
            phase: allPicked ? 'guess' : 'pick',
            message: allPicked
              ? `${safePlayers[rSeat]?.name} (राजा): “मेरा मंत्री कौन?” — ${safePlayers[mSeat]?.name} (मंत्री), चोर पहचानो!`
              : remoteState.message,
            seq: Math.max(prev.seq || 0, remoteState.seq || 0),
          };
        }
        return prev;
      }
      if ((remoteState.seq || 0) >= (prev.seq || 0)) {
        return remoteState;
      }
      return prev;
    });
  }, [remoteState, mode]);

  // Trigger natural paper-toss animation on every new round
  useEffect(() => {
    setTossing(true);
    const t = setTimeout(() => setTossing(false), 620);
    return () => clearTimeout(t);
  }, [state.tossId]);

  useEffect(() => {
    return () => stopSpeaking();
  }, []);

  const mySeat = mode === 'online' ? Math.max(0, safePlayers.findIndex((p) => p.id === youId)) : null;
  const roles = Array.isArray(state.roles) && state.roles.length === 4 ? state.roles : ['raja', 'mantri', 'sipahi', 'chor'];
  const rajaSeat = Math.max(0, roles.indexOf('raja'));
  const mantriSeat = Math.max(0, roles.indexOf('mantri'));
  const chorSeat = Math.max(0, roles.indexOf('chor'));
  const sipahiSeat = Math.max(0, roles.indexOf('sipahi'));

  const rajaPlayer = safePlayers[rajaSeat];
  const rajaGender = detectGenderFromName(rajaPlayer?.name || '');

  // Safe functional commit helper (fixes Round 8 stale closure / dropped state bugs!)
  const commitUpdate = (updater) => {
    const prev = stateRef.current;
    const next = typeof updater === 'function' ? updater(prev) : updater;
    if (!next) return;
    const stamped = { ...next, seq: (prev.seq || 0) + 1 };
    stateRef.current = stamped;
    setState(stamped);
    if (mode === 'online' && onSyncState) onSyncState(stamped);
    if (stamped.phase === 'finished' && prev.phase !== 'finished') {
      const maxSc = Math.max(...stamped.scores);
      const winnerIdx = stamped.scores.indexOf(maxSc);
      sfx.win();
      launchConfetti(55);
      if (onGameFinish) onGameFinish(safePlayers[winnerIdx], maxSc, 'parchi4');
    }
  };

  // Automatically speak "मेरा मंत्री कौन?" in Raja's gender voice once per round
  useEffect(() => {
    if (state.phase === 'guess' && lastSpokenRoundRef.current.guess !== state.round) {
      lastSpokenRoundRef.current.guess = state.round;
      const roundNum = state.round;
      const t = setTimeout(() => {
        speakHindi('मेरा मंत्री कौन?', {
          speakerName: rajaPlayer?.name || '',
          gender: rajaGender,
          onDone: () => {
            guessSpeechDoneRef.current = roundNum;
          },
        });
      }, 350);
      return () => clearTimeout(t);
    }
  }, [state.phase, state.round, rajaPlayer?.name, rajaGender]);

  // Automatically speak result phrase once per round
  useEffect(() => {
    if (state.phase === 'result' && lastSpokenRoundRef.current.result !== state.round) {
      lastSpokenRoundRef.current.result = state.round;
      const speaker = state.caught ? safePlayers[mantriSeat] : safePlayers[chorSeat];
      const phrase = state.caught
        ? 'यही चोर है! शाबाश, मंत्री ने चोर को पकड़ लिया!'
        : 'यही चोर है? नहीं, यह तो सिपाही निकला! चोर बच गया!';
      const t = setTimeout(() => {
        speakHindi(phrase, { speakerName: speaker?.name || '' });
      }, 450);
      return () => clearTimeout(t);
    }
  }, [state.phase, state.round, state.caught]);

  // Measure live seat positions so Mantri's pointing hand aims accurately on BOTH desktop & mobile layouts
  useEffect(() => {
    if (state.phase !== 'result' || state.mantriGuess === null) {
      setHandLine(null);
      return;
    }

    const measure = () => {
      const container = tableGridRef.current;
      const fromEl = seatRefs.current[mantriSeat];
      const toEl = seatRefs.current[state.mantriGuess];
      if (!container || !fromEl || !toEl) return;
      const cRect = container.getBoundingClientRect();
      const fRect = fromEl.getBoundingClientRect();
      const tRect = toEl.getBoundingClientRect();

      const fx = fRect.left - cRect.left + fRect.width / 2;
      const fy = fRect.top - cRect.top + fRect.height * 0.36;
      const tx = tRect.left - cRect.left + tRect.width / 2;
      const ty = tRect.top - cRect.top + tRect.height * 0.36;

      const dx = tx - fx;
      const dy = ty - fy;
      const len = Math.hypot(dx, dy) || 1;
      const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
      const sx = fx + (dx / len) * Math.min(34, len * 0.2);
      const sy = fy + (dy / len) * Math.min(34, len * 0.2);
      const ex = tx - (dx / len) * Math.min(46, len * 0.28);
      const ey = ty - (dy / len) * Math.min(46, len * 0.28);

      setHandLine({ w: cRect.width, h: cRect.height, sx, sy, ex, ey, angle });
    };

    const raf = requestAnimationFrame(measure);
    window.addEventListener('resize', measure);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', measure);
    };
  }, [state.phase, state.round, mantriSeat, state.mantriGuess]);

  const revealSeat = (seat) => {
    commitUpdate((prev) => {
      if (prev.phase !== 'pick' || prev.revealed[seat]) return null;
      sfx.chitFlip();
      const revealed = [...prev.revealed];
      revealed[seat] = true;

      const allPicked = revealed.every(Boolean);
      const pRoles = prev.roles;
      const rSeat = Math.max(0, pRoles.indexOf('raja'));
      const mSeat = Math.max(0, pRoles.indexOf('mantri'));

      if (allPicked) {
        return {
          ...prev,
          revealed,
          phase: 'guess',
          message: `${safePlayers[rSeat]?.name} (राजा): “मेरा मंत्री कौन?” — ${safePlayers[mSeat]?.name} (मंत्री), चोर पहचानो!`,
        };
      }
      return {
        ...prev,
        revealed,
        message: `${safePlayers[seat]?.name} ne apni parchi dekh li.`,
      };
    });
  };

  const handleGuess = (guessedSeat) => {
    commitUpdate((prev) => {
      if (prev.phase !== 'guess') return null;
      const pRoles = prev.roles;
      const rSeat = Math.max(0, pRoles.indexOf('raja'));
      const mSeat = Math.max(0, pRoles.indexOf('mantri'));
      const cSeat = Math.max(0, pRoles.indexOf('chor'));
      const sSeat = Math.max(0, pRoles.indexOf('sipahi'));
      if (guessedSeat === rSeat || guessedSeat === mSeat) return null;

      const caught = guessedSeat === cSeat;
      const roundPts = [0, 0, 0, 0];
      roundPts[rSeat] = 1000;
      roundPts[sSeat] = 500;
      if (caught) {
        roundPts[mSeat] = 800;
        roundPts[cSeat] = 0;
        sfx.correct();
        launchConfetti(28);
      } else {
        roundPts[mSeat] = 0;
        roundPts[cSeat] = 800;
        sfx.capture();
      }

      const scores = prev.scores.map((sc, i) => sc + roundPts[i]);
      const roundHistory = [
        ...(prev.roundHistory || []),
        { round: prev.round, pts: roundPts, caught },
      ];

      return {
        ...prev,
        scores,
        roundHistory,
        mantriGuess: guessedSeat,
        caught,
        phase: 'result',
        message: caught
          ? `सही पकड़ा! ${safePlayers[mSeat]?.name} ने चोर (${safePlayers[cSeat]?.name}) को पकड़ लिया!`
          : `चूक गए! ${safePlayers[cSeat]?.name} असली चोर था और 800 पॉइंट्स ले गया!`,
      };
    });
  };

  // Auto-open bots' chits during pick phase (depends on round, tossId, revealed, tossing, localPeekSeat)
  useEffect(() => {
    if (state.phase !== 'pick' || tossing || localPeekSeat !== null) return;
    const botSeats = safePlayers
      .map((p, idx) => (p.isBot && !state.revealed[idx] ? idx : -1))
      .filter((i) => i !== -1);
    if (botSeats.length === 0) return;
    if (mode === 'online' && safePlayers[0]?.id !== youId) return;

    const t = setTimeout(() => revealSeat(botSeats[0]), 520);
    return () => clearTimeout(t);
  }, [state.phase, state.round, state.tossId, state.revealed.join(','), tossing, localPeekSeat]);

  // Same-phone multi-human mode: chit opens directly on table & auto-hides cleanly after 2.8s (no fold button!)
  useEffect(() => {
    if (mode === 'online' || localPeekSeat === null) return;
    const seatToClose = localPeekSeat;
    const t = setTimeout(() => {
      setLocalPeekSeat((cur) => (cur === seatToClose ? null : cur));
      revealSeat(seatToClose);
    }, 2800);
    return () => clearTimeout(t);
  }, [localPeekSeat, mode]);

  // Bot Mantri guesses Chor (FIX: waits for Raja's voice to finish + natural pause so voices never merge!)
  useEffect(() => {
    if (state.phase !== 'guess') return;
    if (!safePlayers[mantriSeat]?.isBot) return;
    if (mode === 'online' && safePlayers[0]?.id !== youId) return;

    let cancelled = false;
    let pollTimer = null;
    const roundNum = state.round;
    const startedAt = Date.now();

    const makeGuess = () => {
      if (cancelled) return;
      const suspects = [chorSeat, sipahiSeat].filter((s) => s !== rajaSeat && s !== mantriSeat);
      if (suspects.length === 0) return;
      const pick = suspects[Math.floor(Math.random() * suspects.length)];
      handleGuess(pick);
    };

    const waitThenGuess = () => {
      if (cancelled) return;
      const elapsed = Date.now() - startedAt;
      const voiceStillPlaying = isSpeaking() && guessSpeechDoneRef.current !== roundNum;
      // Wait at least 2.8s AND let Raja's phrase finish cleanly (hard cap 6.5s so bots never stall)
      if (voiceStillPlaying && elapsed < 6500) {
        pollTimer = setTimeout(waitThenGuess, 250);
        return;
      }
      if (elapsed < 2800) {
        pollTimer = setTimeout(waitThenGuess, Math.max(200, 2800 - elapsed));
        return;
      }
      // Small breathing gap after Raja's sentence ends
      pollTimer = setTimeout(makeGuess, voiceStillPlaying ? 0 : 450);
    };

    pollTimer = setTimeout(waitThenGuess, 2800);
    return () => {
      cancelled = true;
      if (pollTimer) clearTimeout(pollTimer);
    };
  }, [state.phase, state.round, state.tossId, mantriSeat, chorSeat, sipahiSeat]);

  const nextRound = () => {
    stopSpeaking();
    setLocalPeekSeat(null);
    commitUpdate((prev) => {
      if (prev.round >= prev.totalRounds) {
        return { ...prev, phase: 'finished' };
      }
      sfx.chitFlip();
      return {
        ...prev,
        roles: shuffledRoles(),
        revealed: [false, false, false, false],
        phase: 'pick',
        round: prev.round + 1,
        mantriGuess: null,
        caught: null,
        tossId: (prev.tossId || 1) + 1,
        message: `Round ${prev.round + 1} — parchiyan uchhal di gayi hain! Apni parchi kholein.`,
      };
    });
  };

  const resetMatch = (roundsCount = state.totalRounds) => {
    stopSpeaking();
    lastSpokenRoundRef.current = { guess: 0, result: 0 };
    guessSpeechDoneRef.current = 0;
    setLocalPeekSeat(null);
    commitUpdate(createInitialParchi4State(safePlayers, roundsCount));
  };

  const replayVoice = () => {
    speakHindi('मेरा मंत्री कौन?', { speakerName: rajaPlayer?.name || '', gender: rajaGender });
  };

  const isMyMantriTurn =
    state.phase === 'guess' &&
    (mode === 'online' ? mantriSeat === mySeat : !safePlayers[mantriSeat]?.isBot);

  const standings = safePlayers
    .map((p, idx) => ({ ...p, score: state.scores[idx], scoreLabel: `${state.scores[idx]} pts` }))
    .sort((a, b) => b.score - a.score);

  const canChangeRounds = state.round === 1 && state.phase === 'pick' && state.revealed.every((r) => !r);

  const humanSeats = safePlayers
    .map((p, idx) => (!p.isBot ? idx : -1))
    .filter((i) => i !== -1);
  const isSoloHumanLocal = mode !== 'online' && humanSeats.length === 1;
  const soloHumanSeat = isSoloHumanLocal ? humanSeats[0] : null;

  const renderSeat = (idx) => {
    const p = safePlayers[idx];
    const role = roleMeta(roles[idx]);
    const isPeekOpenHere = mode !== 'online' && localPeekSeat === idx;
    const isSoloMyOpen = isSoloHumanLocal && idx === soloHumanSeat && state.revealed[idx];
    const showFace =
      state.phase === 'result' ||
      (state.phase === 'guess' && (idx === rajaSeat || idx === mantriSeat)) ||
      (mode === 'online' && idx === mySeat && state.revealed[idx]) ||
      isSoloMyOpen ||
      isPeekOpenHere;
    const canPeek =
      state.phase === 'pick' &&
      !state.revealed[idx] &&
      !p.isBot &&
      (mode !== 'online' || idx === mySeat);
    const canSuspect =
      state.phase === 'guess' &&
      isMyMantriTurn &&
      idx !== rajaSeat &&
      idx !== mantriSeat;
    const isWrongGuess = state.phase === 'result' && state.mantriGuess === idx && !state.caught;

    let speech = null;
    let mood = null;
    if (state.phase === 'guess' && idx === rajaSeat) {
      speech = 'मेरा मंत्री कौन?';
    } else if (state.phase === 'result') {
      if (idx === mantriSeat) {
        speech = state.caught ? 'यही चोर है! पकड़ा!' : 'यही चोर है? 😅';
        mood = state.caught ? 'happy' : 'sad';
      } else if (state.caught && idx === chorSeat) {
        speech = 'पकड़ा गया! 😱';
        mood = 'shock';
      } else if (!state.caught && idx === state.mantriGuess) {
        speech = 'मैं नहीं हूँ! 😲';
        mood = 'shock';
      } else if (!state.caught && idx === chorSeat) {
        speech = 'बच गया! 😆';
        mood = 'sneaky';
      } else if (idx === rajaSeat) {
        mood = state.caught ? 'happy' : null;
      }
    }

    const handleChitClick = () => {
      if (tossing) return;
      if (isPeekOpenHere) {
        // Quick tap on own open chit closes it immediately and marks it seen
        setLocalPeekSeat(null);
        revealSeat(idx);
        return;
      }
      if (canPeek) {
        if (mode === 'online' || isSoloHumanLocal) {
          revealSeat(idx);
        } else {
          // Multi-human same phone: if another chit was still open, finish it first, then open this one right on table
          if (localPeekSeat !== null && localPeekSeat !== idx) {
            revealSeat(localPeekSeat);
          }
          sfx.chitFlip();
          setLocalPeekSeat(idx);
        }
      } else if (canSuspect) {
        handleGuess(idx);
      }
    };

    const myVisualBase = mode === 'online' ? mySeat : 0;
    const visualSeat = (idx - myVisualBase + 4) % 4;

    return (
      <div
        key={`${state.tossId}-${p.id}`}
        ref={(el) => { seatRefs.current[idx] = el; }}
        className={`bench-seat seat-${visualSeat}`}
      >
        <ParchiCharacter
          seatIdx={idx}
          name={p.name}
          isBot={p.isBot}
          visibleRole={showFace ? roles[idx] : null}
          caught={state.phase === 'result' ? state.caught : null}
          speech={speech}
          mood={mood}
          showHandWave={state.phase === 'guess' && idx === rajaSeat}
          accused={state.phase === 'result' && state.mantriGuess === idx}
          active={isPeekOpenHere || (state.phase === 'pick' && canPeek) || (state.phase === 'guess' && idx === mantriSeat)}
        />

        <button
          type="button"
          className={`notebook-chit compact ${showFace ? 'unfolded' : 'folded-shut'} ${isPeekOpenHere ? 'open-here' : ''} ${canSuspect ? 'suspect' : ''} ${canPeek ? 'pickable' : ''}`}
          style={{
            '--angle': `${SCATTER_ANGLES[idx]}deg`,
            '--delay': `${idx * 0.07}s`,
            borderColor: showFace ? role.border : '#C8B99B',
          }}
          onClick={handleChitClick}
        >
          {!showFace ? (
            <div className="folded-front">
              <div className="fold-crease-x" />
              <div className="fold-crease-y" />
              <div className="fold-corner" />
              <div className="chit-pen-name">{p.name}</div>
              <div className="chit-tap-note">
                {state.revealed[idx]
                  ? canSuspect
                    ? 'चोर? टैप'
                    : 'देख ली ✓'
                  : canPeek
                    ? 'खोलें'
                    : 'बंद'}
              </div>
            </div>
          ) : (
            <div className="unfolded-face" style={{ borderColor: role.border }}>
              <div className="ink-stamp small" style={{ color: role.stamp, borderColor: role.border }}>
                <span className="ink-hindi">{role.hindi}</span>
                <span className="ink-en">{role.label}</span>
              </div>
              <div className="ink-points small" style={{ color: role.stamp }}>
                {state.phase === 'result'
                  ? state.roundHistory?.[state.roundHistory.length - 1]?.pts?.[idx] ?? role.pts
                  : role.pts}{' '}
                अंक
              </div>
              {isWrongGuess && <div className="wrong-tag">गलत शक</div>}
              {isPeekOpenHere && <div className="peek-timer-line" />}
            </div>
          )}
        </button>
      </div>
    );
  };

  return (
    <div className="game-screen">
      <div className="game-topbar classic-topbar">
        <div className="turn-banner" style={{ background: '#5C4033', color: '#FAF3E0' }}>
          Round {state.round} / {state.totalRounds}
        </div>
        <div className="status-toast classic-toast">{state.message}</div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {mode !== 'online' && (
            <button className="btn-ghost" style={{ padding: '7px 11px', fontSize: '0.8rem' }} onClick={() => setEditingNames((v) => !v)}>
              <Pencil size={14} /> Names
            </button>
          )}
          <button className="btn-ghost" style={{ padding: '7px 11px', fontSize: '0.8rem' }} onClick={onExit}>
            Exit
          </button>
        </div>
      </div>

      {editingNames && mode !== 'online' && (
        <div className="panel" style={{ padding: 12 }}>
          <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#5C4033', marginBottom: 8 }}>
            Naam badlein (ladki ke naam par female character &amp; Hindi voice; ladke ke naam par male!)
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 8 }}>
            {safePlayers.map((p, idx) => (
              <input
                key={p.id}
                className="text-input"
                style={{ padding: '8px 10px', fontSize: '0.86rem' }}
                value={localNames[idx] ?? p.name}
                maxLength={16}
                placeholder={`Player ${idx + 1}`}
                onChange={(e) => {
                  const val = e.target.value;
                  setLocalNames((prev) => prev.map((n, i) => (i === idx ? val : n)));
                }}
              />
            ))}
          </div>
        </div>
      )}

      {/* Classic Wooden Bench with 4 Seated 2D Characters */}
      <div className="school-desk">
        <div className="desk-top-row">
          <span className="desk-title">राजा • मंत्री • चोर • सिपाही</span>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            {canChangeRounds && (mode !== 'online' || safePlayers[0]?.id === youId) && (
              <div className="round-toggle">
                {[5, 10].map((r) => (
                  <button
                    key={r}
                    type="button"
                    className={state.totalRounds === r ? 'active' : ''}
                    onClick={() => resetMatch(r)}
                  >
                    {r} Rounds
                  </button>
                ))}
              </div>
            )}
            {state.phase === 'guess' && (
              <button type="button" className="voice-btn" onClick={replayVoice}>
                <Volume2 size={15} />
                मेरा मंत्री कौन?
                <span className="voice-tag">{rajaGender === 'female' ? '♀' : '♂'}</span>
              </button>
            )}
          </div>
        </div>

        <div ref={tableGridRef} className={`classic-table-grid ${tossing ? 'tossing' : ''}`}>
          {[0, 1, 2, 3].map(renderSeat)}

          {handLine && (
            <svg
              className="pointing-hand-overlay"
              viewBox={`0 0 ${Math.max(1, handLine.w)} ${Math.max(1, handLine.h)}`}
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="mantri-hand-skin" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#FFE2C6" />
                  <stop offset="55%" stopColor="#F2BC91" />
                  <stop offset="100%" stopColor="#C78355" />
                </linearGradient>
                <filter id="hand-shadow" x="-30%" y="-30%" width="160%" height="160%">
                  <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="rgba(40,22,8,0.42)" />
                </filter>
              </defs>
              <line
                x1={handLine.sx}
                y1={handLine.sy}
                x2={handLine.ex}
                y2={handLine.ey}
                stroke={state.caught ? '#10B981' : '#EF4444'}
                strokeWidth="4.5"
                strokeLinecap="round"
                strokeDasharray="9 8"
                className="pointing-aim-line"
              />
              <g
                className="pointing-hand-mover"
                style={{
                  '--sx': `${handLine.sx}px`,
                  '--sy': `${handLine.sy}px`,
                  '--ex': `${handLine.ex}px`,
                  '--ey': `${handLine.ey}px`,
                  '--ang': `${handLine.angle}deg`,
                }}
              >
                <g filter="url(#hand-shadow)">
                  {/* Royal cuff / sleeve */}
                  <rect x="-32" y="-12" width="12" height="24" rx="4" fill="#1D4ED8" stroke="#1E3A8A" strokeWidth="2" />
                  {/* Palm */}
                  <rect x="-22" y="-13" width="24" height="24" rx="9" fill="url(#mantri-hand-skin)" stroke="#5C3A21" strokeWidth="2.2" />
                  {/* Extended index finger pointing right (+X) */}
                  <rect x="-2" y="-12" width="32" height="9.5" rx="4.8" fill="url(#mantri-hand-skin)" stroke="#5C3A21" strokeWidth="2.2" />
                  {/* Fingernail gloss */}
                  <ellipse cx="25.5" cy="-7.2" rx="3" ry="2.2" fill="#FFF7ED" opacity="0.85" />
                  {/* Folded fingers */}
                  <rect x="-4" y="-2" width="16" height="7" rx="3.5" fill="#E6A97B" stroke="#5C3A21" strokeWidth="1.8" />
                  <rect x="-6" y="4.5" width="14" height="6.8" rx="3.4" fill="#DDA071" stroke="#5C3A21" strokeWidth="1.8" />
                  {/* Thumb tucked slightly */}
                  <rect x="-15" y="-18" width="13" height="7.5" rx="3.7" transform="rotate(-22 -10 -14)" fill="url(#mantri-hand-skin)" stroke="#5C3A21" strokeWidth="1.9" />
                </g>
              </g>
            </svg>
          )}
        </div>

        {state.phase === 'result' && (
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button type="button" className="classic-action-btn" onClick={nextRound}>
              {state.round >= state.totalRounds ? 'अंतिम स्कोर देखें ♛' : `Round ${state.round + 1} — पर्ची उछालें →`}
            </button>
          </div>
        )}
      </div>

      {/* Classic School Notebook Score Sheet */}
      <section className="notebook-sheet">
        <div className="sheet-header">
          <span>📓 स्कोर कॉपी ({state.round}/{state.totalRounds})</span>
          <button
            type="button"
            className="btn-ghost"
            style={{ padding: '4px 10px', fontSize: '0.76rem' }}
            onClick={() => resetMatch(state.totalRounds)}
          >
            <RotateCcw size={13} /> Reset
          </button>
        </div>
        <div className="sheet-scroll">
          <table className="score-table">
            <thead>
              <tr>
                <th>Rnd</th>
                {safePlayers.map((p) => (
                  <th key={p.id}>{p.name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(state.roundHistory || []).map((row) => (
                <tr key={row.round}>
                  <td>R{row.round}</td>
                  {row.pts.map((pt, idx) => (
                    <td key={idx} className={pt === 1000 ? 'hi-raja' : pt === 0 ? 'hi-chor' : ''}>
                      {pt}
                    </td>
                  ))}
                </tr>
              ))}
              <tr className="sheet-total-row">
                <td>Total</td>
                {state.scores.map((sc, idx) => (
                  <td key={idx}>{sc}</td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <AdSlot placement="footer" />

      {state.phase === 'finished' && (
        <WinnerOverlay
          title={`${standings[0]?.name} Jeet Gaya!`}
          subtitle={`${state.totalRounds} Rounds Raja–Mantri–Chor–Sipahi Champion!`}
          standings={standings}
          onPlayAgain={() => resetMatch(state.totalRounds)}
          onHome={onExit}
        />
      )}
    </div>
  );
}
