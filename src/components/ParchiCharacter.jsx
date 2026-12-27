import React, { useId } from 'react';
import { detectGenderFromName } from '../utils/voice';

const SKIN_PALETTES = [
  { hi: '#FFE2C6', mid: '#F2BC91', lo: '#C78355' },
  { hi: '#F8D2B0', mid: '#DFA173', lo: '#A86B43' },
  { hi: '#FFE9D4', mid: '#F4C8A8', lo: '#C88D66' },
  { hi: '#EFC097', mid: '#CE8E60', lo: '#935833' },
];

const OUTFIT_PALETTES = [
  { hi: '#60A5FA', mid: '#2563EB', lo: '#1E3A8A', trim: '#BFDBFE' },
  { hi: '#F87171', mid: '#DC2626', lo: '#7F1D1D', trim: '#FECACA' },
  { hi: '#34D399', mid: '#059669', lo: '#064E3B', trim: '#A7F3D0' },
  { hi: '#A78BFA', mid: '#7C3AED', lo: '#4C1D95', trim: '#DDD6FE' },
];

const ROLE_OUTFITS = {
  raja: { hi: '#FDE047', mid: '#CA8A04', lo: '#713F12', trim: '#FEF08A' },
  mantri: { hi: '#60A5FA', mid: '#1D4ED8', lo: '#1E3A5F', trim: '#BFDBFE' },
  sipahi: { hi: '#4ADE80', mid: '#15803D', lo: '#14532D', trim: '#BBF7D0' },
  chor: { hi: '#64748B', mid: '#334155', lo: '#0F172A', trim: '#EF4444' },
};

const HAIR_COLORS = [
  { hi: '#4A3A30', lo: '#1B120C' },
  { hi: '#5C3D2E', lo: '#24150E' },
  { hi: '#3D3B4D', lo: '#12101A' },
  { hi: '#6B4226', lo: '#2B180B' },
];

function shadeHex(hex, percent) {
  if (!hex || typeof hex !== 'string' || !hex.startsWith('#') || hex.length !== 7) {
    return hex || '#6C3BFF';
  }
  const num = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.max(0, ((num >> 16) & 255) + Math.round(2.55 * percent)));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 255) + Math.round(2.55 * percent)));
  const b = Math.min(255, Math.max(0, (num & 255) + Math.round(2.55 * percent)));
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

/**
 * Glossy 3D-toy-style illustrated seated character used across ALL BrainPlay Hub games
 * (4 Parchi, Ludo, Saap Sidi, Kids Chess).
 * Automatically adapts look from male/female name and supports role props, waving hand,
 * expressive moods, speech bubbles, and seat color accents.
 */
export default function ParchiCharacter({
  seatIdx = 0,
  name = '',
  isBot = false,
  visibleRole = null, // 'raja' | 'mantri' | 'sipahi' | 'chor' | null
  caught = null,
  speech = null,
  active = false,
  accentColor = null,
  subLabel = null,
  size = 'md', // 'sm' | 'md'
  mood = null, // 'happy' | 'sad' | 'shock' | 'sneaky' | null
  showHandWave = false,
  accused = false,
  compactName = false,
}) {
  const uid = useId().replace(/:/g, '');
  const gender = detectGenderFromName(name);
  const skin = SKIN_PALETTES[seatIdx % SKIN_PALETTES.length];
  const hair = HAIR_COLORS[seatIdx % HAIR_COLORS.length];

  const baseOutfit = visibleRole && ROLE_OUTFITS[visibleRole]
    ? ROLE_OUTFITS[visibleRole]
    : accentColor
      ? {
          hi: shadeHex(accentColor, 26),
          mid: accentColor,
          lo: shadeHex(accentColor, -28),
          trim: '#FFFFFF',
        }
      : OUTFIT_PALETTES[seatIdx % OUTFIT_PALETTES.length];

  const isRaja = visibleRole === 'raja';
  const isMantri = visibleRole === 'mantri';
  const isSipahi = visibleRole === 'sipahi';
  const isChor = visibleRole === 'chor';

  const effectiveMood =
    mood ||
    (isChor && caught === true ? 'shock' : isChor && caught === false ? 'sneaky' : null);
  const isShocked = effectiveMood === 'shock';
  const isSneaky = effectiveMood === 'sneaky';
  const isSad = effectiveMood === 'sad';
  const isHappy = effectiveMood === 'happy';

  const skinGradId = `skin-${uid}`;
  const botGradId = `bot-${uid}`;
  const bodyGradId = `body-${uid}`;
  const hairGradId = `hair-${uid}`;
  const crownGradId = `crown-${uid}`;

  return (
    <div
      className={`p2d-char p2d-size-${size} ${active ? 'active' : ''} ${accused ? 'accused' : ''} ${isHappy ? 'happy-bob' : ''}`}
      style={accentColor ? { '--seat-accent': accentColor } : undefined}
    >
      {speech && <div className="p2d-speech">{speech}</div>}

      <div className="p2d-avatar-wrap">
        <svg viewBox="0 0 100 100" className="p2d-svg" aria-hidden="true">
          <defs>
            <radialGradient id={skinGradId} cx="36%" cy="28%" r="70%">
              <stop offset="0%" stopColor={skin.hi} />
              <stop offset="56%" stopColor={skin.mid} />
              <stop offset="100%" stopColor={skin.lo} />
            </radialGradient>
            <radialGradient id={botGradId} cx="34%" cy="26%" r="72%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="52%" stopColor="#CBD5E1" />
              <stop offset="100%" stopColor="#64748B" />
            </radialGradient>
            <linearGradient id={bodyGradId} x1="20%" y1="0%" x2="80%" y2="100%">
              <stop offset="0%" stopColor={baseOutfit.hi} />
              <stop offset="55%" stopColor={baseOutfit.mid} />
              <stop offset="100%" stopColor={baseOutfit.lo} />
            </linearGradient>
            <linearGradient id={hairGradId} x1="25%" y1="0%" x2="75%" y2="100%">
              <stop offset="0%" stopColor={hair.hi} />
              <stop offset="100%" stopColor={hair.lo} />
            </linearGradient>
            <linearGradient id={crownGradId} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="48%" stopColor="#FACC15" />
              <stop offset="100%" stopColor="#B45309" />
            </linearGradient>
          </defs>

          {/* Soft 3D contact shadow under seated character */}
          <ellipse cx="50" cy="91" rx="31" ry="6.5" fill="rgba(26, 18, 42, 0.28)" />

          {/* Round 3D Kurta / Jacket Torso */}
          <path
            d="M 16 91 C 16 64, 30 57, 50 57 C 70 57, 84 64, 84 91 Z"
            fill={`url(#${bodyGradId})`}
            stroke="rgba(25, 18, 12, 0.72)"
            strokeWidth="2.2"
          />
          {/* Subtle torso specular highlight */}
          <ellipse cx="38" cy="70" rx="11" ry="5" transform="rotate(-18 38 70)" fill="rgba(255,255,255,0.22)" />

          {/* Collar / V-neck */}
          <path
            d="M 38 58 L 50 73 L 62 58"
            fill="none"
            stroke={isRaja ? '#FEF08A' : isChor ? '#EF4444' : baseOutfit.trim}
            strokeWidth="3.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {isRaja && (
            <circle cx="50" cy="73" r="4" fill="#DC2626" stroke="#FEF08A" strokeWidth="1.5" />
          )}

          {/* Neck with chin shadow */}
          <rect
            x="42.5"
            y="49"
            width="15"
            height="12"
            rx="6"
            fill={isBot ? `url(#${botGradId})` : skin.lo}
            stroke="rgba(25, 18, 12, 0.65)"
            strokeWidth="1.8"
          />

          {/* Female long back hair */}
          {gender === 'female' && !isBot && (
            <path
              d="M 22 39 C 19 60, 27 72, 36 67 L 64 67 C 73 72, 81 60, 78 39 Z"
              fill={`url(#${hairGradId})`}
              stroke="rgba(25, 18, 12, 0.75)"
              strokeWidth="2"
            />
          )}

          {/* Ears */}
          <circle cx="25.5" cy="40" r="6" fill={`url(#${skinGradId})`} stroke="rgba(25, 18, 12, 0.7)" strokeWidth="2" />
          <circle cx="74.5" cy="40" r="6" fill={`url(#${skinGradId})`} stroke="rgba(25, 18, 12, 0.7)" strokeWidth="2" />

          {/* 3D Shaded Head */}
          <ellipse
            cx="50"
            cy="39"
            rx="24"
            ry="22.5"
            fill={isBot ? `url(#${botGradId})` : `url(#${skinGradId})`}
            stroke="rgba(25, 18, 12, 0.75)"
            strokeWidth="2.3"
          />
          {/* Forehead glossy 3D sheen */}
          <ellipse cx="41" cy="27" rx="7.5" ry="3.8" transform="rotate(-18 41 27)" fill="rgba(255,255,255,0.34)" />

          {/* Hair / Bot Visor & Antenna */}
          {isBot ? (
            <>
              <line x1="50" y1="16" x2="50" y2="7" stroke="#475569" strokeWidth="3.2" strokeLinecap="round" />
              <circle cx="50" cy="6.5" r="4.8" fill="#10B981" stroke="#064E3B" strokeWidth="1.6" />
              <circle cx="48.5" cy="5.2" r="1.5" fill="#A7F3D0" />
              <rect x="30" y="21" width="40" height="8.5" rx="4.2" fill="#334155" />
              <rect x="33" y="22.5" width="16" height="2.4" rx="1.2" fill="#38BDF8" opacity="0.85" />
            </>
          ) : (
            <>
              <path
                d={
                  gender === 'female'
                    ? 'M 25 37 C 24 16, 39 12, 50 12 C 61 12, 76 16, 75 37 C 68 26, 59 23, 50 24 C 41 23, 32 26, 25 37 Z'
                    : 'M 26 35 C 26 16, 39 12, 50 12 C 61 12, 74 16, 74 35 C 67 24, 57 22, 50 23 C 42 21, 33 24, 26 35 Z'
                }
                fill={`url(#${hairGradId})`}
                stroke="rgba(25, 18, 12, 0.8)"
                strokeWidth="2"
              />
              {/* Glossy hair highlight arc */}
              <path
                d="M 35 19 Q 48 14 61 18"
                fill="none"
                stroke="rgba(255,255,255,0.28)"
                strokeWidth="2.8"
                strokeLinecap="round"
              />
            </>
          )}

          {/* Chor Mask */}
          {isChor && (
            <rect
              x="28"
              y="30"
              width="44"
              height="13.5"
              rx="6.7"
              fill="#1E293B"
              stroke="#020617"
              strokeWidth="1.8"
            />
          )}

          {/* Eyes (glossy 3D Pixar-style dots) */}
          {!isChor ? (
            <>
              <circle cx="41" cy="38" r={isShocked ? 5.2 : 4.2} fill="#FFFFFF" stroke="rgba(20,16,30,0.25)" strokeWidth="1" />
              <circle cx="59" cy="38" r={isShocked ? 5.2 : 4.2} fill="#FFFFFF" stroke="rgba(20,16,30,0.25)" strokeWidth="1" />
              <circle cx="41.4" cy="38.2" r={isShocked ? 2.4 : 2.9} fill="#1E1B4B" />
              <circle cx="59.4" cy="38.2" r={isShocked ? 2.4 : 2.9} fill="#1E1B4B" />
              <circle cx="40" cy="36.8" r="1.25" fill="#FFFFFF" />
              <circle cx="58" cy="36.8" r="1.25" fill="#FFFFFF" />
            </>
          ) : (
            <>
              <circle cx="41" cy="37" r={isShocked ? 4.8 : 4.1} fill="#FFFFFF" />
              <circle cx="59" cy="37" r={isShocked ? 4.8 : 4.1} fill="#FFFFFF" />
              <circle cx="41.6" cy="37" r="2.1" fill="#0F172A" />
              <circle cx="59.6" cy="37" r="2.1" fill="#0F172A" />
            </>
          )}

          {/* Cute Bindi for female characters */}
          {gender === 'female' && !isBot && !isChor && (
            <circle cx="50" cy="31" r="2.1" fill="#DC2626" stroke="#FFFFFF" strokeWidth="0.6" />
          )}

          {/* Soft 3D rosy cheeks */}
          {!isChor && !isBot && (
            <>
              <ellipse cx="34" cy="45" rx="4.6" ry="2.4" fill="rgba(244, 63, 94, 0.28)" />
              <ellipse cx="66" cy="45" rx="4.6" ry="2.4" fill="rgba(244, 63, 94, 0.28)" />
            </>
          )}

          {/* Mouth expressions */}
          {isShocked ? (
            <ellipse cx="50" cy="50.5" rx="5" ry="5.5" fill="#7F1D1D" stroke="#1F1209" strokeWidth="1.6" />
          ) : isSad ? (
            <path d="M 42 52 Q 50 45 58 52" fill="none" stroke="#3B2314" strokeWidth="2.6" strokeLinecap="round" />
          ) : isSneaky ? (
            <path d="M 42 50 Q 52 54 60 46" fill="none" stroke="#1F1209" strokeWidth="2.6" strokeLinecap="round" />
          ) : isHappy ? (
            <>
              <path d="M 41 47 Q 50 58 59 47 Z" fill="#991B1B" stroke="#3B2314" strokeWidth="1.8" strokeLinejoin="round" />
              <path d="M 43 48 Q 50 50.5 57 48" fill="none" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
            </>
          ) : (
            <path d="M 42 48 Q 50 54.5 58 48" fill="none" stroke="#3B2314" strokeWidth="2.6" strokeLinecap="round" />
          )}

          {/* Shocked sweat drop */}
          {isShocked && (
            <path d="M 73 24 Q 79 32 73 36 Q 67 32 73 24 Z" fill="#38BDF8" stroke="#0369A1" strokeWidth="1.4" />
          )}

          {/* Role Headwear (3D Shaded!) */}
          {isRaja && (
            <g>
              <path
                d="M 28 21 L 31 6 L 41 14 L 50 3 L 59 14 L 69 6 L 72 21 Z"
                fill={`url(#${crownGradId})`}
                stroke="#78350F"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              <circle cx="50" cy="14" r="2.8" fill="#EF4444" stroke="#FEF08A" strokeWidth="0.9" />
              <circle cx="38" cy="16" r="1.8" fill="#38BDF8" />
              <circle cx="62" cy="16" r="1.8" fill="#38BDF8" />
            </g>
          )}
          {isMantri && (
            <path
              d="M 25 23 Q 50 3 75 23 L 70 27 Q 50 14 30 27 Z"
              fill={`url(#${bodyGradId})`}
              stroke="#1E3A8A"
              strokeWidth="2"
            />
          )}
          {isSipahi && (
            <g>
              <path
                d="M 26 22 Q 50 8 74 22 L 78 26 L 22 26 Z"
                fill={`url(#${bodyGradId})`}
                stroke="#14532D"
                strokeWidth="2"
              />
              <circle cx="50" cy="18" r="2.8" fill="#FACC15" stroke="#78350F" strokeWidth="1" />
            </g>
          )}
        </svg>

        {/* Raja Waving Calling Hand */}
        {showHandWave && (
          <div className="p2d-wave-hand" aria-hidden="true">
            <svg viewBox="0 0 48 48" width="42" height="42">
              <defs>
                <radialGradient id={`whand-${uid}`} cx="38%" cy="32%" r="72%">
                  <stop offset="0%" stopColor={skin.hi} />
                  <stop offset="65%" stopColor={skin.mid} />
                  <stop offset="100%" stopColor={skin.lo} />
                </radialGradient>
              </defs>
              <g stroke="#5C3A21" strokeWidth="2" strokeLinejoin="round" fill={`url(#whand-${uid})`}>
                {/* Fingers */}
                <rect x="13" y="8" width="5.5" height="17" rx="2.7" transform="rotate(-14 15 16)" />
                <rect x="20" y="5" width="5.8" height="19" rx="2.9" transform="rotate(-3 23 14)" />
                <rect x="27" y="7" width="5.6" height="17" rx="2.8" transform="rotate(8 30 15)" />
                <rect x="33" y="13" width="5" height="13" rx="2.5" transform="rotate(19 35 19)" />
                {/* Thumb */}
                <rect x="7" y="21" width="11" height="5.6" rx="2.8" transform="rotate(-24 12 24)" />
                {/* Palm */}
                <rect x="13" y="19" width="24" height="20" rx="8" />
                {/* Royal gold bangle */}
                <rect x="15" y="36" width="20" height="5.5" rx="2.7" fill="#FACC15" stroke="#854D0E" />
              </g>
            </svg>
          </div>
        )}
      </div>

      <div className="p2d-name-row">
        <div className={`p2d-name ${compactName ? 'compact' : ''}`}>
          {accentColor && <span className="p2d-dot" style={{ background: accentColor }} />}
          <span>{name}</span>
        </div>
        {subLabel && <div className="p2d-sublabel">{subLabel}</div>}
      </div>
    </div>
  );
}
