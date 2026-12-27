import React from 'react';
import { Trophy, RotateCcw, Home } from 'lucide-react';
import AdSlot from './AdSlot';

export default function WinnerOverlay({ title, subtitle, standings = [], onPlayAgain, onHome }) {
  return (
    <div className="modal-backdrop">
      <div className="modal-card" style={{ textAlign: 'center' }}>
        <div style={{ fontSize: '3.4rem', lineHeight: 1 }}>👑</div>
        <h2 style={{ fontSize: '1.7rem', margin: '8px 0 4px', color: 'var(--primary)' }}>
          {title}
        </h2>
        {subtitle && (
          <p style={{ fontWeight: 800, color: 'var(--ink-soft)', marginBottom: 14 }}>
            {subtitle}
          </p>
        )}

        {standings.length > 0 && (
          <div style={{ marginBottom: 14, textAlign: 'left' }}>
            {standings.map((p, idx) => (
              <div key={p.id || idx} className="leaderboard-row">
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span>{['🥇', '🥈', '🥉', '4️⃣'][idx] || `${idx + 1}.`}</span>
                  <span>{p.avatar}</span>
                  <span>{p.name}</span>
                </div>
                <span style={{ color: 'var(--primary)' }}>
                  {p.scoreLabel ?? `${p.score ?? 0} pts`}
                </span>
              </div>
            ))}
          </div>
        )}

        <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
          <button className="btn-primary" onClick={onPlayAgain}>
            <RotateCcw size={17} /> Play Again
          </button>
          <button className="btn-ghost" onClick={onHome}>
            <Home size={17} /> All Games
          </button>
        </div>

        <AdSlot placement="winner" />
      </div>
    </div>
  );
}
