import React, { useState, useEffect, useRef } from 'react';
import { RotateCcw, Home as HomeIcon } from 'lucide-react';
import WinnerOverlay from '../components/WinnerOverlay';
import { sfx } from '../utils/sound';
import { launchConfetti } from '../utils/confetti';

const BASE_TILES = [
  { id: 0, name: 'START', kind: 'start', price: 0, rent: 0, houseCost: 0, color: '#10B981', icon: '🏁' },
  { id: 1, name: 'Delhi', kind: 'city', price: 120, rent: 35, houseCost: 60, color: '#EF4444', icon: '🏛️' },
  { id: 2, name: 'Jaipur', kind: 'city', price: 100, rent: 30, houseCost: 50, color: '#EC4899', icon: '🏰' },
  { id: 3, name: 'Treasure', kind: 'bonus', price: 0, rent: 0, houseCost: 0, color: '#F59E0B', icon: '🎁' },
  { id: 4, name: 'Goa', kind: 'city', price: 140, rent: 40, houseCost: 70, color: '#06B6D4', icon: '🏖️' },
  { id: 5, name: 'Mumbai', kind: 'city', price: 180, rent: 55, houseCost: 90, color: '#2563EB', icon: '🌆' },
  { id: 6, name: 'Agra', kind: 'city', price: 110, rent: 32, houseCost: 55, color: '#8B5CF6', icon: '🕌' },
  { id: 7, name: 'Chance', kind: 'chance', price: 0, rent: 0, houseCost: 0, color: '#F97316', icon: '🎲' },
  { id: 8, name: 'Rest', kind: 'rest', price: 0, rent: 0, houseCost: 0, color: '#64748B', icon: '☕' },
  { id: 9, name: 'Kolkata', kind: 'city', price: 130, rent: 38, houseCost: 65, color: '#EAB308', icon: '🌉' },
  { id: 10, name: 'Shimla', kind: 'city', price: 115, rent: 34, houseCost: 55, color: '#14B8A6', icon: '⛰️' },
  { id: 11, name: 'Treasure', kind: 'bonus', price: 0, rent: 0, houseCost: 0, color: '#F59E0B', icon: '💎' },
  { id: 12, name: 'Chennai', kind: 'city', price: 135, rent: 40, houseCost: 70, color: '#F43F5E', icon: '🌴' },
  { id: 13, name: 'Bengaluru', kind: 'city', price: 170, rent: 50, houseCost: 85, color: '#6366F1', icon: '🚀' },
  { id: 14, name: 'Pune', kind: 'city', price: 125, rent: 36, houseCost: 60, color: '#0EA5E9', icon: '🎓' },
  { id: 15, name: 'Kochi', kind: 'city', price: 105, rent: 30, houseCost: 50, color: '#22C55E', icon: '⛵' },
];

// 5x5 outer loop coordinates (16 tiles clockwise)
const RING_COORDS = [
  [0, 0], [0, 1], [0, 2], [0, 3], [0, 4],
  [1, 4], [2, 4], [3, 4],
  [4, 4], [4, 3], [4, 2], [4, 1], [4, 0],
  [3, 0], [2, 0], [1, 0],
];

function freshTiles() {
  return BASE_TILES.map((t) => ({ ...t, owner: null, houses: 0 }));
}

function calcNetWorth(idx, cash, tiles) {
  let total = cash[idx] || 0;
  for (const t of tiles) {
    if (t.owner === idx) total += t.price + t.houses * t.houseCost;
  }
  return total;
}

export function createInitialBusinessState(players) {
  return {
    tiles: freshTiles(),
    positions: players.map(() => 0),
    cash: players.map(() => 1000),
    bankrupt: players.map(() => false),
    turn: 0,
    dice: null,
    round: 1,
    maxRounds: 12,
    pendingBuyTile: null,
    winner: null,
    phase: 'roll', // 'roll' | 'buy' | 'finished'
    message: `${players[0]?.name || 'Player 1'} dice roll karein! Sabko ₹1000 mile hain.`,
    seq: 1,
  };
}

export default function MiniBusiness({
  players,
  mode,
  youId,
  remoteState,
  onSyncState,
  onGameFinish,
  onExit,
}) {
  const [state, setState] = useState(() => remoteState || createInitialBusinessState(players));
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
      const nw = calcNetWorth(stamped.winner, stamped.cash, stamped.tiles);
      onGameFinish(players[stamped.winner], nw, 'business');
    }
  };

  const advanceTurn = (prev, cash, tiles, bankrupt, positions, dice, msgPrefix) => {
    const alive = bankrupt.map((b, i) => (!b ? i : -1)).filter((i) => i !== -1);
    let nextTurn = prev.turn;
    for (let i = 1; i <= players.length; i++) {
      const c = (prev.turn + i) % players.length;
      if (!bankrupt[c]) { nextTurn = c; break; }
    }
    const nextRound = nextTurn <= prev.turn ? prev.round + 1 : prev.round;

    if (alive.length <= 1 || nextRound > prev.maxRounds) {
      let bestIdx = alive[0] ?? 0;
      let bestWorth = -Infinity;
      for (const i of alive) {
        const w = calcNetWorth(i, cash, tiles);
        if (w > bestWorth) { bestWorth = w; bestIdx = i; }
      }
      return {
        ...prev,
        tiles,
        cash,
        bankrupt,
        positions,
        dice,
        pendingBuyTile: null,
        winner: bestIdx,
        phase: 'finished',
        message: `🏆 ${players[bestIdx]?.name} ₹${bestWorth} ke sath Business King ban gaya!`,
      };
    }

    return {
      ...prev,
      tiles,
      cash,
      bankrupt,
      positions,
      dice,
      turn: nextTurn,
      round: nextRound,
      pendingBuyTile: null,
      phase: 'roll',
      message: `${msgPrefix} Ab ${players[nextTurn]?.name} ki baari!`,
    };
  };

  const rollDice = () => {
    commit((prev) => {
      if (prev.phase !== 'roll') return null;
      sfx.dice();
      const seat = prev.turn;
      const d = 1 + Math.floor(Math.random() * 6);
      const positions = [...prev.positions];
      const cash = [...prev.cash];
      const tiles = prev.tiles.map((t) => ({ ...t }));
      const bankrupt = [...prev.bankrupt];

      const oldPos = positions[seat];
      const newPos = (oldPos + d) % tiles.length;
      positions[seat] = newPos;

      let note = `${players[seat]?.name} ne ${d} chal kar ${tiles[newPos].name} par pahunche.`;
      if (oldPos + d >= tiles.length) {
        cash[seat] += 200;
        note += ' (START bonus +₹200!)';
      }

      const tile = tiles[newPos];
      if (tile.kind === 'bonus') {
        cash[seat] += 150;
        sfx.correct();
        note += ' Treasure +₹150!';
      } else if (tile.kind === 'chance') {
        const delta = Math.random() < 0.55 ? 120 : -80;
        cash[seat] = Math.max(0, cash[seat] + delta);
        note += delta > 0 ? ' Chance: Lucky +₹120!' : ' Chance: Tax -₹80!';
      } else if (tile.kind === 'city') {
        if (tile.owner === null && cash[seat] >= tile.price) {
          return {
            ...prev,
            tiles,
            cash,
            bankrupt,
            positions,
            dice: d,
            pendingBuyTile: newPos,
            phase: 'buy',
            message: `${players[seat]?.name}: ${tile.name} kharido (₹${tile.price}) ya skip karo?`,
          };
        }
        if (tile.owner === seat && tile.houses < 3 && cash[seat] >= tile.houseCost) {
          return {
            ...prev,
            tiles,
            cash,
            bankrupt,
            positions,
            dice: d,
            pendingBuyTile: newPos,
            phase: 'buy',
            message: `${tile.name} par Ghar banayein (₹${tile.houseCost})? Rent badhega!`,
          };
        }
        if (tile.owner !== null && tile.owner !== seat) {
          const rent = tile.rent * (1 + tile.houses);
          cash[seat] -= rent;
          cash[tile.owner] += rent;
          sfx.capture();
          note += ` Rent -₹${rent} ${players[tile.owner]?.name} ko diya!`;
          if (cash[seat] < 0) {
            cash[seat] = 0;
            bankrupt[seat] = true;
            note += ` (${players[seat]?.name} bankrupt!)`;
          }
        }
      }

      return advanceTurn(prev, cash, tiles, bankrupt, positions, d, note);
    });
  };

  const resolveBuy = (accept) => {
    commit((prev) => {
      if (prev.phase !== 'buy' || prev.pendingBuyTile === null) return null;
      const seat = prev.turn;
      const tiles = prev.tiles.map((t) => ({ ...t }));
      const cash = [...prev.cash];
      const tile = tiles[prev.pendingBuyTile];
      let note = `${players[seat]?.name} ne skip kiya.`;

      if (accept) {
        if (tile.owner === null && cash[seat] >= tile.price) {
          cash[seat] -= tile.price;
          tile.owner = seat;
          sfx.correct();
          note = `🎉 ${players[seat]?.name} ne ${tile.name} kharid liya!`;
        } else if (tile.owner === seat && tile.houses < 3 && cash[seat] >= tile.houseCost) {
          cash[seat] -= tile.houseCost;
          tile.houses += 1;
          sfx.correct();
          note = `🏠 ${tile.name} par Ghar #${tile.houses} ban gaya!`;
        }
      }

      return advanceTurn(prev, cash, tiles, [...prev.bankrupt], [...prev.positions], prev.dice, note);
    });
  };

  const canAct =
    state.phase !== 'finished' &&
    (mode === 'online' ? state.turn === mySeat : !players[state.turn]?.isBot);

  // Bot turns
  useEffect(() => {
    if (state.phase === 'finished') return;
    if (!players[state.turn]?.isBot) return;
    if (mode === 'online' && players[0]?.id !== youId) return;

    const t = setTimeout(() => {
      if (stateRef.current.phase === 'roll') rollDice();
      else if (stateRef.current.phase === 'buy') resolveBuy(true);
    }, 860);
    return () => clearTimeout(t);
  }, [state.phase, state.turn, state.seq]);

  const standings = players
    .map((p, i) => {
      const worth = calcNetWorth(i, state.cash, state.tiles);
      return { ...p, score: worth, scoreLabel: `₹${worth} net` };
    })
    .sort((a, b) => b.score - a.score);

  const pendingTile = state.pendingBuyTile !== null ? state.tiles[state.pendingBuyTile] : null;

  return (
    <div className="game-screen mg-wrap">
      <div className="mg-topbar">
        <div className="mg-title">🏙️ Mini Business (R{Math.min(state.round, state.maxRounds)}/{state.maxRounds})</div>
        <button
          type="button"
          className="btn-ghost mg-sm-btn"
          onClick={() => commit(createInitialBusinessState(players))}
        >
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="mg-players-row">
        {players.map((p, idx) => (
          <div
            key={p.id || idx}
            className={`mg-player-chip ${state.turn === idx && state.phase !== 'finished' ? 'active' : ''}`}
            style={{ borderColor: state.turn === idx ? p.color : undefined }}
          >
            <span>{p.avatar}</span>
            <strong>{p.name}</strong>
            <span className="mg-badge" style={{ background: p.color, color: '#fff' }}>
              ₹{state.cash[idx] ?? 0}
            </span>
          </div>
        ))}
      </div>

      <div className="mg-status">{state.message}</div>

      {/* 5x5 Indian Cities Loop Board */}
      <div className="biz-grid">
        {state.tiles.map((tile, idx) => {
          const [r, c] = RING_COORDS[idx];
          const occupants = players.filter((_, pi) => state.positions[pi] === idx && !state.bankrupt[pi]);
          return (
            <div
              key={tile.id}
              className="biz-tile"
              style={{
                gridRow: r + 1,
                gridColumn: c + 1,
                borderTop: `4px solid ${tile.color}`,
                background: tile.owner !== null ? `${players[tile.owner]?.color}1A` : '#fff',
              }}
            >
              <div className="biz-tile-icon">{tile.icon}</div>
              <div className="biz-tile-name">{tile.name}</div>
              {tile.price > 0 && (
                <div className="biz-tile-price">
                  {tile.owner !== null ? `${'🏠'.repeat(tile.houses) || players[tile.owner]?.avatar}` : `₹${tile.price}`}
                </div>
              )}
              {occupants.length > 0 && (
                <div className="biz-tokens">
                  {occupants.map((p) => (
                    <span key={p.id}>{p.avatar}</span>
                  ))}
                </div>
              )}
            </div>
          );
        })}

        {/* Center control hub */}
        <div className="biz-center">
          <div className="biz-dice-val">{state.dice ? `🎲 ${state.dice}` : '🎲'}</div>
          {canAct && state.phase === 'roll' && (
            <button type="button" className="btn-primary biz-roll-btn" onClick={rollDice}>
              Roll Dice
            </button>
          )}
          {canAct && state.phase === 'buy' && pendingTile && (
            <div className="biz-buy-box">
              <div style={{ fontSize: '0.78rem', fontWeight: 900 }}>
                {pendingTile.owner === null
                  ? `Buy ${pendingTile.name} ₹${pendingTile.price}?`
                  : `House ₹${pendingTile.houseCost}?`}
              </div>
              <div style={{ display: 'flex', gap: 6, justifyContent: 'center', marginTop: 6 }}>
                <button type="button" className="btn-teal" style={{ padding: '6px 12px', fontSize: '0.78rem' }} onClick={() => resolveBuy(true)}>
                  <HomeIcon size={13} /> Yes
                </button>
                <button type="button" className="btn-ghost" style={{ padding: '6px 12px', fontSize: '0.78rem' }} onClick={() => resolveBuy(false)}>
                  Skip
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {state.phase === 'finished' && (
        <WinnerOverlay
          title={`${players[state.winner]?.name || 'Winner'} Wins!`}
          subtitle="Indian Cities Mini Business King!"
          standings={standings}
          onPlayAgain={() => commit(createInitialBusinessState(players))}
          onHome={onExit}
        />
      )}
    </div>
  );
}
