import React from 'react';
import { Volume2, VolumeX, Home, Wifi } from 'lucide-react';

export default function Navbar({ onHome, muted, onToggleMute, roomCode, showHomeBtn }) {
  return (
    <header className="navbar">
      <button className="brand" onClick={onHome} title="Go to Home">
        <div className="brand-badge">🎲</div>
        <div className="brand-text">
          <strong>BrainPlay Hub</strong>
          <span>Classic Multiplayer Games</span>
        </div>
      </button>

      <div className="nav-actions">
        {roomCode && (
          <span className="room-pill">
            <Wifi size={14} /> {roomCode}
          </span>
        )}
        {showHomeBtn && (
          <button className="icon-btn" onClick={onHome}>
            <Home size={16} /> Home
          </button>
        )}
        <button className="icon-btn" onClick={onToggleMute} aria-label="Toggle Sound">
          {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
        </button>
      </div>
    </header>
  );
}
