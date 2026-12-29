import React, { useState, useEffect, useRef } from 'react';
import { RotateCcw } from 'lucide-react';
import WinnerOverlay from '../components/WinnerOverlay';
import { sfx } from '../utils/sound';
import { launchConfetti } from '../utils/confetti';

const CHOICES = [
  { id: 'rock', label: 'Stone', emoji: '✊' },
  { id: 'paper', label: 'Paper', emoji: '✋' },
  { id: 'scissors', label: 'Scissors', emoji: '✌️' },
];

function judge(a, b) {
  if (a === b) return 'draw';
  if (
    (a === 'rock' && b === 'scissors') ||
    (a === 'paper' && b === 'rock') ||
    (a === 'scissors' && b === 'paper')
  ) {
    return 0;
  }
  return 1;
}

export function createInitialRPSState(players) {
  return {
    picks: [null, null],
    scores: [0, 0],
    lives: [3, 3],
    round: 1,
    maxRounds: 5,
    phase: 'pick', // 'pick' | 'reveal' | 'finished'
    roundWinner: null,
    winner: null,
    message: 'Chupke se apna move chuno — Stone, Paper ya Scissors!',
    seq: 1,
  };
}

export default function RPS({
  players: rawPlayers,
  mode,
  youId,
  remoteState,
  onSyncState,
  onGameFinish,
  onExit,
}) {
  const players = rawPlayers.slice(0, 2);
  const [state, setState] = useState(() => remoteState || createInitialRPSState(players));
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    if (mode !== 'online' || !remoteState) return;
    setState((prev) => {
      if (!prev) return remoteState;
      // Merge simultaneous secret picks during same round!
      if (remoteState.round === prev.round && remoteState.phase === 'pick' && prev.phase === 'pick') {
        const picks = [
          prev.picks[0] || remoteState.picks?.[0] || null,
          prev.picks[1] || remoteState.picks?.[1] || null,
        ];
        if (picks[0] && picks[1]) {
          const res = judge(picks[0], picks[1]);
          const scores = [...prev.scores];
          const lives = [...prev.lives];
          if (res === 0 || res === 1) {
            scores[res] += 1;
            const loser = res === 0 ? 1 : 0;
            lives[loser] = Math.max(0, lives[loser] - 1);
          }
          const done = lives[0] === 0 || lives[1] === 0 || prev.round >= prev.maxRounds;
          const winner = done
            ? (scores[0] > scores[1] ? 0 : scores[1] > scores[0] ? 1 : 'draw')
            : null;
          return {
            ...remoteState,
            picks,
            scores,
            lives,
            roundWinner: res,
            winner,
            phase: done ? 'finished' : 'reveal',
            seq: Math.max(prev.seq || 0, remoteState.seq || 0),
          };
        }
        return {
          ...remoteState,
          picks,
          seq: Math.max(prev.seq || 0, remoteState.seq || 0),
        };
      }
      return (remoteState.seq || 0) >= (prev.seq || 0) ? remoteState : prev;
    });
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
      launchConfetti(42);
      onGameFinish(players[stamped.winner], (stamped.scores[stamped.winner] || 0) * 50, 'rps');
    }
  };

  const choose = (seat, choiceId) => {
    sfx.tap();
    commit((prev) => {
      if (prev.phase !== 'pick' || prev.picks[seat]) return null;
      const picks = [...prev.picks];
      picks[seat] = choiceId;

      if (picks[0] && picks[1]) {
        const res = judge(picks[0], picks[1]);
        const scores = [...prev.scores];
        const lives = [...prev.lives];
        let message = 'Draw! Dono ne same chuna!';
        if (res === 0 || res === 1) {
          scores[res] += 1;
          const loser = res === 0 ? 1 : 0;
          lives[loser] = Math.max(0, lives[loser] - 1);
          message = `${players[res]?.name} ne Round ${prev.round} jeeta!`;
          sfx.correct();
        }
        const done = lives[0] === 0 || lives[1] === 0 || prev.round >= prev.maxRounds;
        const winner = done
          ? (scores[0] > scores[1] ? 0 : scores[1] > scores[0] ? 1 : 'draw')
          : null;
        return {
          ...prev,
          picks,
          scores,
          lives,
          roundWinner: res,
          winner,
          phase: done ? 'finished' : 'reveal',
          message,
        };
      }
      return {
        ...prev,
        picks,
        message: `${players[seat]?.name} ne lock kar diya! Ab dusre ki baari…`,
      };
    });
  };

  // Bot picks automatically once human picks (or right away)
  useEffect(() => {
    if (state.phase !== 'pick') return;
    const botSeat = players.findIndex((p, i) => p.isBot && !state.picks[i]);
    if (botSeat === -1) return;
    if (mode === 'online' && players[0]?.id !== youId) return;
    const t = setTimeout(() => {
      const pick = CHOICES[Math.floor(Math.random() * 3)].id;
      choose(botSeat, pick);
    }, 650);
    return () => clearTimeout(t);
  }, [state.phase, state.round, state.picks.join(',')]);

  // Determine which seat is picking right now in pass-and-play
  const activeSeat = mode === 'online'
    ? mySeat
    : (state.picks[0] === null ? 0 : 1);

  const canPick = state.phase === 'pick' && activeSeat !== null && !state.picks[activeSeat] && !players[activeSeat]?.isBot;

  const nextRound = () => {
    sfx.tap();
    commit((prev) => ({
      ...prev,
      picks: [null, null],
      round: prev.round + 1,
      roundWinner: null,
      phase: 'pick',
      message: `Round ${prev.round + 1} — apna move lock karein!`,
    }));
  };

  const standings = players
    .map((p, i) => ({
      ...p,
      score: state.scores[i] || 0,
      scoreLabel: `${state.scores[i] || 0} pts • ${'❤️'.repeat(state.lives[i] || 0) || '0'}`,
    }))
    .sort((a, b) => b.score - a.score);

  const getEmoji = (id) => CHOICES.find((c) => c.id === id)?.emoji || '❔';

  return (
    <div className="game-screen mg-wrap">
      <div className="mg-topbar">
        <div className="mg-title">✊✋✌️ RPS • Round {state.round}/{state.maxRounds}</div>
        <button
          type="button"
          className="btn-ghost mg-sm-btn"
          onClick={() => commit(createInitialRPSState(players))}
        >
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="mg-players-row">
        {players.map((p, idx) => (
          <div key={p.id || idx} className={`mg-player-chip ${state.phase === 'pick' && activeSeat === idx ? 'active' : ''}`}>
            <span>{p.avatar}</span>
            <strong>{p.name}</strong>
            <span className="mg-badge">{state.scores[idx] || 0} pts</span>
            <span className="mg-lives">{'❤️'.repeat(state.lives[idx] || 0)}</span>
          </div>
        ))}
      </div>

      <div className="mg-status">{state.message}</div>

      <div className="rps-arena">
        {[0, 1].map((idx) => {
          const locked = Boolean(state.picks[idx]);
          const reveal = state.phase === 'reveal' || state.phase === 'finished';
          return (
            <div key={idx} className="rps-card">
              <div className="rps-card-name">{players[idx]?.avatar} {players[idx]?.name}</div>
              <div className={`rps-hand ${reveal ? 'reveal' : ''}`}>
                {reveal ? getEmoji(state.picks[idx]) : (locked ? '🔒' : '⏳')}
              </div>
              <div className="rps-card-sub">
                {reveal ? state.picks[idx]?.toUpperCase() : (locked ? 'Locked!' : 'Choosing…')}
              </div>
            </div>
          );
        })}
      </div>

      {state.phase === 'pick' && canPick && (
        <>
          <div style={{ textAlign: 'center', fontWeight: 900, fontSize: '0.9rem', color: 'var(--primary)', marginBottom: 8 }}>
            {players[activeSeat]?.name}, apna move chuno:
          </div>
          <div className="rps-choices">
            {CHOICES.map((ch) => (
              <button
                key={ch.id}
                type="button"
                className="rps-choice-btn"
                onClick={() => choose(activeSeat, ch.id)}
              >
                <span style={{ fontSize: '2.2rem' }}>{ch.emoji}</span>
                <span>{ch.label}</span>
              </button>
            ))}
          </div>
        </>
      )}

      {state.phase === 'reveal' && (
        <div className="mg-center-actions">
          <button type="button" className="btn-primary" onClick={nextRound}>
            Next Round ({state.round + 1}) →
          </button>
        </div>
      )}

      {state.phase === 'finished' && (
        <WinnerOverlay
          title={state.winner === 'draw' ? 'Tie Match!' : `${players[state.winner]?.name} Wins!`}
          subtitle="Rock Paper Scissors — Best of 5"
          standings={standings}
          onPlayAgain={() => commit(createInitialRPSState(players))}
          onHome={onExit}
        />
      )}
    </div>
  );
}
