import React, { useState, useEffect } from 'react';
import { Users, Bot, Wifi, Trophy, Sparkles } from 'lucide-react';
import AdSlot from './AdSlot';
import { getApiBaseUrl } from '../config/app';

const AVATARS = ['😀', '😎', '🤩', '🥳', '😄', '🚀', '⭐', '🎯'];

const GAMES = [
  {
    id: 'ludo',
    title: 'Ludo',
    hindi: 'क्लासिक लूडो',
    emoji: '🎲',
    desc: 'Classic 4-player Ludo! Roll 6, move your normal gotis, land on safe stars & race home first.',
    tags: ['2–4 Players', 'Classic Dice', 'Online & Bots'],
    cls: 'ludo',
  },
  {
    id: 'chess',
    title: 'Kids Chess',
    hindi: 'किड्स शतरंज',
    emoji: '♟️',
    desc: 'Bright, simple Chess with legal-move dots, piece move tips & an instant Hint button.',
    tags: ['2 Players', 'Easy Hints', 'Online & Bots'],
    cls: 'chess',
  },
  {
    id: 'parchi4',
    title: '4 Parchi',
    hindi: 'राजा • मंत्री • चोर • सिपाही',
    emoji: '👑',
    desc: 'Classic school desk folded chits! 10 rounds with Hindi “मेरा मंत्री कौन?” voice & score copy.',
    tags: ['4 Players', '10 Rounds', 'Hindi Voice'],
    cls: 'parchi4',
  },
  {
    id: 'saapsidi',
    title: 'Saap Sidi',
    hindi: 'साँप और सीढ़ी',
    emoji: '🐍',
    desc: 'Classic Snakes & Ladders with 3D pawn gotis, Ludo dice & the exact same synced board on every phone!',
    tags: ['2–4 Players', 'Ludo Dice', 'Synced Board'],
    cls: 'saapsidi',
  },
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
  const [playerCounts, setPlayerCounts] = useState({ ludo: 4, saapsidi: 4, parchi4: 4 });

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('room');
    if (code) setJoinCode(code.toUpperCase());

    fetch(`${getApiBaseUrl()}/api/leaderboard`)
      .then((r) => r.json())
      .then((d) => setLeaders(Array.isArray(d.entries) ? d.entries.slice(0, 6) : []))
      .catch(() => {});
  }, []);

  const getCount = (gameId) => {
    if (gameId === 'chess') return 2;
    return playerCounts[gameId] || 4;
  };

  return (
    <div>
      {/* Hero */}
      <section className="hero-card">
        <div className="hero-badge">
          <Sparkles size={14} /> Free • Simple • Online Multiplayer
        </div>
        <h1>Khelo Doston &amp; Family Ke Saath! 🎉</h1>
        <p>
          Classic Ludo, Kids Chess, 4 Parchi (Raja–Mantri–Chor–Sipahi) aur Saap Sidi — sab bilkul
          simple aur mazedar ek hi jagah!
        </p>
      </section>

      {/* Player Profile + Join Room */}
      <section className="setup-strip">
        <div className="panel">
          <div className="panel-title">😊 Apna Naam Chuno</div>
          <div className="input-row">
            <input
              className="text-input"
              placeholder="Jaise: Aarav, Diya, Rahul..."
              maxLength={18}
              value={profile.name}
              onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))}
            />
          </div>
          <div className="avatar-picker">
            {AVATARS.map((av) => (
              <button
                key={av}
                className={`avatar-chip ${profile.avatar === av ? 'active' : ''}`}
                onClick={() => setProfile((p) => ({ ...p, avatar: av }))}
                type="button"
              >
                {av}
              </button>
            ))}
          </div>
        </div>

        <div className="panel">
          <div className="panel-title">
            <Wifi size={18} color="#06B69A" /> Join Friend’s Online Room
          </div>
          <div className="input-row">
            <input
              className="text-input code-input"
              placeholder="ROOM CODE"
              maxLength={6}
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
            />
            <button
              className="btn-teal"
              disabled={joinCode.trim().length < 4}
              onClick={() => onJoinOnline(joinCode.trim().toUpperCase())}
            >
              Join
            </button>
          </div>
          {joinError && (
            <p style={{ color: '#DC2626', fontSize: '0.8rem', fontWeight: 800, marginTop: 8 }}>
              {joinError}
            </p>
          )}
          <p style={{ fontSize: '0.78rem', color: 'var(--ink-soft)', fontWeight: 700, marginTop: 8 }}>
            Door ke dost ka 6-letter code daalein aur turant live khelna shuru karein!
          </p>
        </div>
      </section>

      {/* 4 Games Grid */}
      <section className="games-grid">
        {GAMES.map((game) => {
          const supportsCountPicker = game.id === 'ludo' || game.id === 'saapsidi' || game.id === 'parchi4';
          const selectedCount = getCount(game.id);
          return (
            <article key={game.id} className={`game-card ${game.cls}`}>
              <div className="game-card-head">
                <div className="game-icon">{game.emoji}</div>
                <div>
                  <h3>{game.title}</h3>
                  <div className="game-hindi">{game.hindi}</div>
                </div>
              </div>

              <p className="game-desc">{game.desc}</p>

              {supportsCountPicker ? (
                <div className="player-mode-row">
                  <span className="player-mode-label">Players:</span>
                  {[2, 3, 4].map((cnt) => (
                    <button
                      key={cnt}
                      type="button"
                      className={`player-mode-pill ${selectedCount === cnt ? 'active' : ''}`}
                      onClick={() => setPlayerCounts((prev) => ({ ...prev, [game.id]: cnt }))}
                    >
                      {cnt}P
                    </button>
                  ))}
                  {game.id === 'parchi4' && selectedCount < 4 && (
                    <span style={{ fontSize: '0.72rem', fontWeight: 800, color: 'var(--ink-soft)' }}>
                      (+{4 - selectedCount} Bot{4 - selectedCount > 1 ? 's' : ''})
                    </span>
                  )}
                </div>
              ) : (
                <div className="tag-row">
                  {game.tags.map((t) => (
                    <span key={t} className="tag">{t}</span>
                  ))}
                </div>
              )}

              <div className="card-actions">
                <button className="btn-primary btn-span" onClick={() => onCreateOnline(game.id, selectedCount)}>
                  <Wifi size={16} /> Play Online ({selectedCount}P)
                </button>
                <button className="btn-teal" onClick={() => onStartLocal(game.id, 'bot', selectedCount)}>
                  <Bot size={15} /> vs Bots ({selectedCount}P)
                </button>
                <button className="btn-amber" onClick={() => onStartLocal(game.id, 'pass', selectedCount)}>
                  <Users size={15} /> Same Phone ({selectedCount}P)
                </button>
              </div>
            </article>
          );
        })}
      </section>

      {/* Future Ads Placeholder */}
      <AdSlot placement="home" />

      {/* Mini Leaderboard */}
      {leaders.length > 0 && (
        <section className="panel" style={{ marginTop: 16 }}>
          <div className="panel-title">
            <Trophy size={18} color="#F59E0B" /> Top Players
          </div>
          {leaders.map((entry, idx) => (
            <div key={entry.id || idx} className="leaderboard-row">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span>{['🥇', '🥈', '🥉'][idx] || `${idx + 1}.`}</span>
                <span>{entry.avatar || '⭐'}</span>
                <span>{entry.name}</span>
                <span className="tag" style={{ textTransform: 'uppercase' }}>{entry.game}</span>
              </div>
              <span style={{ color: 'var(--primary)' }}>{entry.score} pts</span>
            </div>
          ))}
        </section>
      )}

      {/* Clean SEO Game Guide */}
      <section className="panel seo-guide" style={{ marginTop: 16 }}>
        <div className="panel-title">🎮 Classic Indian Board &amp; School Games Online</div>
        <div className="seo-grid">
          <div>
            <h4>Classic Ludo Online</h4>
            <p>Play simple 2–4 player Ludo with classic round gotis, smooth rolling dice, safe stars, and real-time online rooms.</p>
          </div>
          <div>
            <h4>Kids Chess</h4>
            <p>Easy beginner Chess with move guides, legal-move dots, and an optional instant Hint button for families and kids.</p>
          </div>
          <div>
            <h4>4 Parchi (Raja–Mantri–Chor–Sipahi)</h4>
            <p>Classic folded paper chits with Hindi voice and a ruled score copy across 10 fun rounds!</p>
          </div>
          <div>
            <h4>Saap Sidi Online (Snakes &amp; Ladders)</h4>
            <p>Climb wooden ladders, dodge snakes, and race realistic 3D pawn gotis to 100 on the same synced board across all phones.</p>
          </div>
        </div>
      </section>
    </div>
  );
}
