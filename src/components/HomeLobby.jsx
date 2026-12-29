import React, { useState, useEffect } from 'react';
import { Users, Bot, Wifi, Trophy, X, Play } from 'lucide-react';
import AdSlot from './AdSlot';
import { getApiBaseUrl } from '../config/app';

const AVATARS = ['😀', '😎', '🤩', '🥳', '😄', '🚀', '⭐', '🎯'];

const TWO_PLAYER_ONLY = new Set(['chess', 'tictactoe', 'connect4', 'rps']);

const GAMES = [
  { id: 'ludo', title: 'Ludo', hindi: 'क्लासिक लूडो', emoji: '🎲', cls: 'lk-ludo', badge: '2–4P' },
  { id: 'parchi4', title: '4 Parchi', hindi: 'राजा मंत्री', emoji: '👑', cls: 'lk-parchi', badge: 'Hindi Voice' },
  { id: 'saapsidi', title: 'Saap Sidi', hindi: 'साँप-सीढ़ी', emoji: '🐍', cls: 'lk-snl', badge: 'New Map' },
  { id: 'chess', title: 'Chess', hindi: 'शतरंज', emoji: '♟️', cls: 'lk-chess', badge: '2P • Hints' },
  { id: 'carrom', title: 'Carrom', hindi: 'कैरम बोर्ड', emoji: '🎯', cls: 'lk-carrom', badge: '2–4P • New' },
  { id: 'uno', title: 'Mini Uno', hindi: 'कलर कार्ड्स', emoji: '🃏', cls: 'lk-uno', badge: '2–4P • Hot' },
  { id: 'business', title: 'Business', hindi: 'इंडियन सिटीज', emoji: '🏙️', cls: 'lk-biz', badge: '2–4P • New' },
  { id: 'bingo', title: 'Bingo', hindi: '5×5 नंबर बिंगो', emoji: '🔢', cls: 'lk-bingo', badge: '2–4P' },
  { id: 'tictactoe', title: 'Zero-Kanta', hindi: '3×3 & 5×5', emoji: '❌', cls: 'lk-ttt', badge: '2P • Fast' },
  { id: 'dotsboxes', title: 'Dots & Boxes', hindi: 'लाइन डिब्बा', emoji: '⬜', cls: 'lk-db', badge: '2–4P' },
  { id: 'atlas', title: 'Atlas Words', hindi: 'वर्ड चेन', emoji: '🔤', cls: 'lk-atlas', badge: '2–4P • Study' },
  { id: 'connect4', title: 'Connect 4', hindi: '4-in-a-Row', emoji: '🔵', cls: 'lk-c4', badge: '2P' },
  { id: 'memory', title: 'Memory Match', hindi: 'जोड़ी ढूंढो', emoji: '🧩', cls: 'lk-mem', badge: '2–4P • Kids' },
  { id: 'rps', title: 'Stone Paper', hindi: 'Best of 5', emoji: '✊', cls: 'lk-rps', badge: '2P • Fast' },
];

export default function HomeLobby({
  profile,
  setProfile,
  onStartLocal,
  onCreateOnline,
  onJoinOnline,
  joinError,
}) {
  const [joinCode, setJoinCode] = useState('');
  const [leaders, setLeaders] = useState([]);
  const [selectedGame, setSelectedGame] = useState(null);
  const [playerCount, setPlayerCount] = useState(4);
  const [showAvatars, setShowAvatars] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('room');
    if (code) setJoinCode(code.toUpperCase());

    fetch(`${getApiBaseUrl()}/api/leaderboard`)
      .then((r) => r.json())
      .then((d) => setLeaders(Array.isArray(d.entries) ? d.entries.slice(0, 5) : []))
      .catch(() => {});
  }, []);

  const openGameModal = (game) => {
    setSelectedGame(game);
    setPlayerCount(TWO_PLAYER_ONLY.has(game.id) ? 2 : 4);
  };

  const effectiveCount = selectedGame && TWO_PLAYER_ONLY.has(selectedGame.id) ? 2 : playerCount;

  return (
    <div className="lk-home">
      {/* Compact Top Player Profile Bar (Ludo King Style) */}
      <section className="lk-profile-bar">
        <button
          type="button"
          className="lk-avatar-btn"
          onClick={() => setShowAvatars((v) => !v)}
          title="Avatar badlein"
        >
          {profile.avatar}
        </button>
        <input
          className="lk-name-input"
          placeholder="Apna Naam..."
          maxLength={16}
          value={profile.name}
          onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))}
        />
        <span className="lk-free-chip">🎤 Free Voice</span>
      </section>

      {showAvatars && (
        <div className="lk-avatar-tray">
          {AVATARS.map((av) => (
            <button
              key={av}
              type="button"
              className={`avatar-chip ${profile.avatar === av ? 'active' : ''}`}
              onClick={() => {
                setProfile((p) => ({ ...p, avatar: av }));
                setShowAvatars(false);
              }}
            >
              {av}
            </button>
          ))}
        </div>
      )}

      {/* Simple Big 2×2 Game Tiles */}
      <div className="lk-heading">Choose Game • गेम चुनें</div>
      <section className="lk-grid">
        {GAMES.map((game) => (
          <button
            key={game.id}
            type="button"
            className={`lk-tile ${game.cls}`}
            onClick={() => openGameModal(game)}
          >
            <span className="lk-tile-badge">{game.badge}</span>
            <span className="lk-tile-emoji">{game.emoji}</span>
            <span className="lk-tile-title">{game.title}</span>
            <span className="lk-tile-sub">{game.hindi}</span>
            <span className="lk-tile-play">
              <Play size={13} fill="currentColor" /> PLAY
            </span>
          </button>
        ))}
      </section>

      {/* Simple Join Room Code Bar */}
      <section className="lk-join-bar">
        <div className="lk-join-head">
          <Wifi size={16} color="#059669" />
          <span>Friend ka Room Code daalo:</span>
        </div>
        <div className="lk-join-row">
          <input
            className="text-input code-input"
            placeholder="CODE"
            maxLength={6}
            value={joinCode}
            onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
          />
          <button
            className="btn-teal lk-join-btn"
            disabled={joinCode.trim().length < 4}
            onClick={() => onJoinOnline(joinCode.trim().toUpperCase())}
          >
            JOIN
          </button>
        </div>
        {joinError && <div className="lk-error">{joinError}</div>}
      </section>

      <AdSlot placement="home" />

      {/* Minimal Top Players (only shown once scores exist) */}
      {leaders.length > 0 && (
        <section className="panel" style={{ marginTop: 14, padding: 14 }}>
          <div className="panel-title" style={{ marginBottom: 8 }}>
            <Trophy size={16} color="#F59E0B" /> Top Players
          </div>
          {leaders.map((entry, idx) => (
            <div key={entry.id || idx} className="leaderboard-row">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span>{['🥇', '🥈', '🥉'][idx] || `${idx + 1}.`}</span>
                <span>{entry.avatar || '⭐'}</span>
                <span>{entry.name}</span>
              </div>
              <span style={{ color: 'var(--primary)' }}>{entry.score}</span>
            </div>
          ))}
        </section>
      )}

      {/* Clean Ludo King Style Game Mode Modal */}
      {selectedGame && (
        <div className="modal-backdrop" onClick={() => setSelectedGame(null)}>
          <div className="lk-modal" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="lk-modal-close"
              onClick={() => setSelectedGame(null)}
              aria-label="Close"
            >
              <X size={18} />
            </button>

            <div className="lk-modal-icon">{selectedGame.emoji}</div>
            <h2 className="lk-modal-title">{selectedGame.title}</h2>
            <div className="lk-modal-sub">{selectedGame.hindi}</div>

            {!TWO_PLAYER_ONLY.has(selectedGame.id) && (
              <div className="lk-count-row">
                {[2, 3, 4].map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    className={`lk-count-pill ${playerCount === cnt ? 'active' : ''}`}
                    onClick={() => setPlayerCount(cnt)}
                  >
                    {cnt}P
                  </button>
                ))}
              </div>
            )}

            {selectedGame.id === 'parchi4' && playerCount < 4 && (
              <div className="lk-bot-note">
                +{4 - playerCount} Bot automatically add honge
              </div>
            )}

            <div className="lk-mode-btns">
              <button
                type="button"
                className="lk-action online"
                onClick={() => {
                  const id = selectedGame.id;
                  setSelectedGame(null);
                  onCreateOnline(id, effectiveCount);
                }}
              >
                <Wifi size={20} />
                <span>Play Online (Friends)</span>
              </button>

              <button
                type="button"
                className="lk-action bots"
                onClick={() => {
                  const id = selectedGame.id;
                  setSelectedGame(null);
                  onStartLocal(id, 'bot', effectiveCount);
                }}
              >
                <Bot size={20} />
                <span>Play vs Bots</span>
              </button>

              <button
                type="button"
                className="lk-action local"
                onClick={() => {
                  const id = selectedGame.id;
                  setSelectedGame(null);
                  onStartLocal(id, 'pass', effectiveCount);
                }}
              >
                <Users size={20} />
                <span>Same Phone</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
