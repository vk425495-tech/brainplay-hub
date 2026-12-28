import React from 'react';

// Pip layouts on a 3×3 grid (positions 0..8) for realistic ivory dice
const PIP_MAP = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

export default function DiceCube({ value = 1, rolling = false, onClick, disabled = false, size = 'md' }) {
  const pips = PIP_MAP[value] || PIP_MAP[1];
  return (
    <button
      type="button"
      className={`real-dice ${size === 'sm' ? 'real-dice-sm' : ''} ${rolling ? 'rolling' : ''} ${!disabled && !rolling ? 'ready' : ''}`}
      onClick={onClick}
      disabled={disabled}
      aria-label={value ? `Dice showing ${value}` : 'Roll dice'}
    >
      {Array.from({ length: 9 }).map((_, idx) => {
        const hasPip = pips.includes(idx);
        return (
          <span key={idx} className="pip-slot">
            {hasPip && (
              <span className={`pip ${value === 1 ? 'pip-red' : ''}`} />
            )}
          </span>
        );
      })}
    </button>
  );
}
