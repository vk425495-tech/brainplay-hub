import React, { useState } from 'react';
import { Copy, Check, Share2, Play, Bot, ArrowLeft } from 'lucide-react';
import { getShareOrigin } from '../config/app';

const GAME_TITLES = {
  ludo: { name: 'Ludo', emoji: '🎲' },
  chess: { name: 'Kids Chess', emoji: '♟️' },
  parchi4: { name: '4 Parchi (Raja–Mantri)', emoji: '👑' },
  saapsidi: { name: 'Saap Sidi (साँप-सीढ़ी)', emoji: '🐍' },
  carrom: { name: 'Carrom Board', emoji: '🎯' },
  tictactoe: { name: 'Zero-Kanta (Tic-Tac-Toe)', emoji: '❌' },
  uno: { name: 'Mini Uno Cards', emoji: '🃏' },
  business: { name: 'Mini Business (India)', emoji: '🏙️' },
  atlas: { name: 'Atlas Word Chain', emoji: '🔤' },
  bingo: { name: 'Number Bingo', emoji: '🔢' },
  dotsboxes: { name: 'Dots & Boxes', emoji: '⬜' },
  memory: { name: 'Memory Match', emoji: '🧩' },
  connect4: { name: 'Connect 4', emoji: '🔵' },
  rps: { name: 'Rock Paper Scissors', emoji: '✊' },
};
const TWO_PLAYER_ONLY = new Set(['chess', 'tictactoe', 'connect4', 'rps']);

export default function RoomLobby({ room, youId, onAddBot, onSetMaxPlayers, onStart, onLeave }) {
  const [copied, setCopied] = useState(false);
  if (!room) return null;

  const isHost = room.hostId === youId;
  const supportsPicker = !TWO_PLAYER_ONLY.has(room.game);
  const maxPlayers = room.settings?.maxPlayers || (TWO_PLAYER_ONLY.has(room.game) ? 2 : 4);
  const meta = GAME_TITLES[room.game] || GAME_TITLES.ludo;
  const shareLink = `${getShareOrigin()}/?room=${room.code}`;

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(room.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored
    }
  };

  const shareInvite = async () => {
    const text = `Aao ${meta.name} khelte hain BrainPlay Hub par! Room Code: ${room.code}\nJoin link: ${shareLink}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: `Join ${meta.name}`, text, url: shareLink });
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore
    }
  };

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(
    `Aao ${meta.name} khelte hain BrainPlay Hub par! 🎮\nRoom Code: ${room.code}\nJoin link: ${shareLink}`
  )}`;

  const seats = Array.from({ length: maxPlayers }, (_, idx) => room.players[idx] || null);
  const canStart = room.players.length >= 2;

  return (
    <div className="lobby-card">
      <div style={{ fontSize: '2.6rem', lineHeight: 1 }}>{meta.emoji}</div>
      <h2 style={{ marginTop: 8 }}>{meta.name} — {maxPlayers}-Player Room</h2>
      <p style={{ color: 'var(--ink-soft)', fontWeight: 700, fontSize: '0.9rem' }}>
        Apne doston ko yeh code ya WhatsApp link bhejein (door se bhi khel sakte hain!)
      </p>

      {supportsPicker && isHost && (
        <div className="player-mode-row" style={{ justifyContent: 'center', marginTop: 10 }}>
          <span className="player-mode-label">Mode:</span>
          {[2, 3, 4].map((cnt) => (
            <button
              key={cnt}
              type="button"
              className={`player-mode-pill ${maxPlayers === cnt ? 'active' : ''}`}
              disabled={cnt < room.players.length}
              onClick={() => onSetMaxPlayers && onSetMaxPlayers(cnt)}
            >
              {cnt} Players
            </button>
          ))}
        </div>
      )}

      <div className="room-code-box">
        <div style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--ink-soft)' }}>
          ROOM CODE
        </div>
        <div className="room-code-big">{room.code}</div>
        <div style={{ display: 'flex', gap: 8, justifyContent: 'center', marginTop: 8, flexWrap: 'wrap' }}>
          <button className="btn-ghost" onClick={copyCode}>
            {copied ? <Check size={16} /> : <Copy size={16} />}
            {copied ? 'Copied!' : 'Copy Code'}
          </button>
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-whatsapp"
          >
            💬 WhatsApp
          </a>
          <button className="btn-teal" style={{ padding: '9px 14px', fontSize: '0.86rem' }} onClick={shareInvite}>
            <Share2 size={15} /> Share
          </button>
        </div>
      </div>

      <div className="seat-grid">
        {seats.map((p, idx) => (
          <div key={idx} className={`seat-card ${p ? '' : 'empty'}`}>
            <div
              className="seat-avatar"
              style={{ background: p ? p.color : '#E2E0EA' }}
            >
              {p ? p.avatar : '➕'}
            </div>
            <div style={{ overflow: 'hidden' }}>
              <div style={{ fontWeight: 900, fontSize: '0.92rem', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>
                {p ? p.name : `Waiting Player ${idx + 1}`}
              </div>
              <div style={{ fontSize: '0.74rem', fontWeight: 800, color: 'var(--ink-soft)' }}>
                {p
                  ? `${p.id === room.hostId ? '👑 Host' : p.isBot ? '🤖 Bot' : '🟢 Ready'}${p.id === youId ? ' (You)' : ''}`
                  : 'Slot empty'}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
        {isHost && room.players.length < maxPlayers && (
          <button className="btn-amber" onClick={onAddBot}>
            <Bot size={17} /> Add Bot
          </button>
        )}
        {isHost ? (
          <button className="btn-primary" disabled={!canStart} onClick={onStart}>
            <Play size={17} /> Start Game ({room.players.length}/{maxPlayers})
          </button>
        ) : (
          <div className="btn-ghost">Waiting for host to start…</div>
        )}
      </div>

      {!canStart && isHost && (
        <p style={{ fontSize: '0.8rem', fontWeight: 800, color: 'var(--pink)', marginTop: 10 }}>
          Kam se kam 2 players chahiye — dost ko invite karein ya “Add Bot” dabayein!
        </p>
      )}

      <button className="btn-ghost" style={{ marginTop: 14 }} onClick={onLeave}>
        <ArrowLeft size={16} /> Leave Room
      </button>
    </div>
  );
}
