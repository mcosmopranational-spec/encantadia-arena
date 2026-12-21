import React from 'react';
import { FIGHTER_ROSTER, FighterId } from '../game/types';

interface FighterPortraitProps {
  id: FighterId;
  mirrored?: boolean;
  className?: string;
}

const CLOTH_COLORS: Record<FighterId, { primary: string; dark: string; trim: string }> = {
  mitena: { primary: '#e3dbc5', dark: '#54616b', trim: '#94a3b8' },
  danaya: { primary: '#7c4a24', dark: '#3d220e', trim: '#eab308' },
  alena: { primary: '#125e43', dark: '#08271d', trim: '#94a3b8' },
  amihan: { primary: '#1e5099', dark: '#0e254c', trim: '#cbd5e1' },
  pirena: { primary: '#9e131c', dark: '#1a151a', trim: '#c9933b' },
  minea: { primary: '#266957', dark: '#12362d', trim: '#facc15' },
  cassiopea: { primary: '#4a297a', dark: '#231042', trim: '#c084fc' },
  gargan: { primary: '#221738', dark: '#0e081a', trim: '#9333ea' },
  adhara: { primary: '#11454a', dark: '#082226', trim: '#2dd4bf' },
  avria: { primary: '#631036', dark: '#2b0618', trim: '#fb7185' },
  ether: { primary: '#7e22ce', dark: '#2e1065', trim: '#c084fc' },
  emre: { primary: '#f0ead8', dark: '#8c7542', trim: '#facc15' },
  arde: { primary: '#47180c', dark: '#1f0904', trim: '#f97316' },
  haliya: { primary: '#ece8dc', dark: '#7c785c', trim: '#4e7a78' },
  agua: { primary: '#188844', dark: '#0e3568', trim: '#9de046' },
  alipato: { primary: '#b91c1c', dark: '#450a0a', trim: '#ff5a1f' },
  sari_a: { primary: '#854d1e', dark: '#3f210b', trim: '#d97706' },
  avilan: { primary: '#1d4ed8', dark: '#0f286e', trim: '#38bdf8' },
  lavanea: { primary: '#c2410c', dark: '#5a1604', trim: '#fb923c' },
  celebes: { primary: '#0369a1', dark: '#082f49', trim: '#38bdf8' },
  harahem: { primary: '#f8fafc', dark: '#9a3412', trim: '#eab308' },
  erenea: { primary: '#38bdf8', dark: '#0f3959', trim: '#e0f2fe' },
  lira: { primary: '#0284c7', dark: '#0c2e54', trim: '#facc15' },
  mira: { primary: '#b91c1c', dark: '#4c070a', trim: '#fb923c' },
};

const EYE_COLORS: Record<FighterId, string> = {
  mitena: '#0284c7',
  danaya: '#16a34a',
  alena: '#06b6d4',
  amihan: '#3b82f6',
  pirena: '#5c2d16',
  minea: '#d97706',
  cassiopea: '#9333ea',
  gargan: '#a855f7',
  adhara: '#14b8a6',
  avria: '#e11d48',
  ether: '#a855f7',
  emre: '#eab308',
  arde: '#f97316',
  haliya: '#6f4222',
  agua: '#15803d',
  alipato: '#ff4500',
  sari_a: '#b45309',
  avilan: '#38bdf8',
  lavanea: '#f97316',
  celebes: '#0ea5e9',
  harahem: '#22c55e',
  erenea: '#7dd3fc',
  lira: '#38bdf8',
  mira: '#ef4444',
};

export const FighterPortrait: React.FC<FighterPortraitProps> = ({ id, mirrored = false, className = '' }) => {
  const profile = FIGHTER_ROSTER[id];
  const accent = profile.accentHex;
  const cloth = CLOTH_COLORS[id];
  const eyeCol = EYE_COLORS[id];
  const isMale =
    id === 'gargan' ||
    id === 'emre' ||
    id === 'arde' ||
    id === 'alipato' ||
    id === 'avilan';

  return (
    <div
      className={`relative overflow-hidden border border-amber-200/45 bg-[#090c14] shadow-[0_3px_12px_rgba(0,0,0,0.88)] ${className}`}
    >
      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(circle at 50% 34%, ${accent}66 0%, #141a2b 62%, #06080e 100%)`,
        }}
      />
      <svg
        viewBox="0 0 64 64"
        className={`relative h-full w-full ${mirrored ? '-scale-x-100' : ''}`}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`cloth-${id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={cloth.primary} />
            <stop offset="100%" stopColor={cloth.dark} />
          </linearGradient>
          <linearGradient id={`skin-${id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fbd3b9" />
            <stop offset="65%" stopColor="#f2ba98" />
            <stop offset="100%" stopColor="#df9c79" />
          </linearGradient>
        </defs>

        {/* Avilan Mulawin Human-Bird Wings behind shoulders */}
        {id === 'avilan' && (
          <g>
            <path d="M18 44 L2 14 L8 30 L3 24 L11 40 L6 38 L16 52 Z" fill="#1d4ed8" stroke="#93c5fd" strokeWidth="0.9" />
            <path d="M46 44 L62 14 L56 30 L61 24 L53 40 L58 38 L48 52 Z" fill="#1d4ed8" stroke="#93c5fd" strokeWidth="0.9" />
          </g>
        )}

        {/* Back Hair Cascade */}
        {!isMale && (
          <path
            d="M15 24 Q13 42 12 58 L52 58 Q51 42 49 24 Q44 10 32 9 Q20 10 15 24 Z"
            fill={
              id === 'mitena'
                ? '#e6dbb6'
                : id === 'erenea'
                  ? '#d6e7f5'
                : id === 'pirena'
                  ? '#b82542'
                  : id === 'mira' || id === 'lavanea'
                    ? '#361116'
                  : id === 'cassiopea'
                    ? '#3c2161'
                    : id === 'ether'
                      ? '#240d3d'
                      : id === 'danaya' || id === 'minea' || id === 'sari_a' || id === 'amihan' || id === 'agua'
                        ? '#2b1911'
                        : id === 'alena'
                          ? '#4a2b18'
                          : '#121520'
            }
          />
        )}

        {/* Royal High Collar / Mantle */}
        {(id === 'mitena' || id === 'minea' || id === 'avria' || id === 'cassiopea' || id === 'ether' || id === 'emre' || id === 'lavanea' || id === 'celebes' || id === 'erenea') && (
          <path
            d="M12 46 L18 31 L46 31 L52 46 Z"
            fill={cloth.dark}
            stroke={cloth.trim}
            strokeWidth="1.2"
          />
        )}

        {/* Layered Shoulder Pauldrons & Brocade Tunic */}
        <path
          d="M3 64 L9 44 L23 39 L41 39 L55 44 L61 64 Z"
          fill={`url(#cloth-${id})`}
          stroke={cloth.trim}
          strokeWidth="1.4"
        />
        <path d="M6 47 L22 41 L20 55 L5 55 Z" fill={cloth.trim} fillOpacity="0.45" stroke="#fde68a" strokeWidth="0.7" />
        <path d="M58 47 L42 41 L44 55 L59 55 Z" fill={cloth.trim} fillOpacity="0.45" stroke="#fde68a" strokeWidth="0.7" />

        {/* Gold Sash & Chest Brilyante Core */}
        <path d="M22 40 L32 61 L42 40" fill="none" stroke="#facc15" strokeWidth="1.1" strokeOpacity="0.75" />
        <polygon points="32,45 36.5,51.5 32,58 27.5,51.5" fill={accent} stroke="#fef08a" strokeWidth="1.1" />
        <circle cx="20.5" cy="45.5" r="2.1" fill="#facc15" stroke="#78350f" strokeWidth="0.5" />
        <circle cx="43.5" cy="45.5" r="2.1" fill="#facc15" stroke="#78350f" strokeWidth="0.5" />

        {/* Peach Skin Neck & Collarbone Shadow */}
        <path d="M26 36 L38 36 L39 44 L32 47 L25 44 Z" fill="#e5a685" />
        <path d="M27 36 L37 36 L35 42 L29 42 Z" fill="#cc8666" opacity="0.45" />

        {/* Natural Rounded Human Ears + Gold Earrings */}
        <ellipse cx="19.8" cy="27.2" rx="1.7" ry="3.1" fill="#eab08d" stroke="#c98867" strokeWidth="0.65" />
        <ellipse cx="44.2" cy="27.2" rx="1.7" ry="3.1" fill="#eab08d" stroke="#c98867" strokeWidth="0.65" />
        {!isMale && (
          <>
            <circle cx="19.6" cy="29.6" r="1.1" fill="#facc15" />
            <circle cx="44.4" cy="29.6" r="1.1" fill="#facc15" />
          </>
        )}

        {/* Roblox R15 Rounded-Cylinder 3D Human Head */}
        <rect
          x={isMale ? 19.6 : 20.2}
          y="13.6"
          width={isMale ? 24.8 : 23.6}
          height="27.6"
          rx="7.6"
          ry="6.4"
          fill={`url(#skin-${id})`}
          stroke="#c98867"
          strokeWidth="0.85"
        />
        {/* Soft Roblox Blush & Minimal Nose Curve */}
        <ellipse cx="24.2" cy="30.6" rx="2.3" ry="1.2" fill="#f08080" opacity="0.24" />
        <ellipse cx="39.8" cy="30.6" rx="2.3" ry="1.2" fill="#f08080" opacity="0.24" />
        <path d="M31.6 29.4 Q32 30.8 33.1 29.8" fill="none" stroke="#c47e5c" strokeWidth="0.9" strokeLinecap="round" />
        {/* Stylized Roblox Human Lips */}
        <path
          d={isMale ? 'M28.2 35.4 Q32 37.2 35.8 35.4 Q32 35.9 28.2 35.4 Z' : 'M28.3 35.0 Q30.4 33.8 32 34.5 Q33.6 33.8 35.7 35.0 Q32 38.0 28.3 35.0 Z'}
          fill={isMale ? '#b8685a' : '#d24e63'}
        />

        {/* Stylized Roblox Expressive Human Eyes (Tall Sclera + Iris + Pupil + Dual Catchlights + Lash Wing) */}
        <ellipse cx="26.8" cy="25.8" rx="2.55" ry="2.2" fill="#ffffff" />
        <ellipse cx="37.2" cy="25.8" rx="2.55" ry="2.2" fill="#ffffff" />
        <circle cx="27" cy="26.0" r="1.55" fill={eyeCol} />
        <circle cx="37" cy="26.0" r="1.55" fill={eyeCol} />
        <circle cx="27" cy="26.0" r="0.82" fill="#090c14" />
        <circle cx="37" cy="26.0" r="0.82" fill="#090c14" />
        <circle cx="27.6" cy="25.2" r="0.52" fill="#ffffff" />
        <circle cx="37.6" cy="25.2" r="0.52" fill="#ffffff" />
        <circle cx="26.35" cy="26.6" r="0.28" fill="#ffffff" />
        <circle cx="36.35" cy="26.6" r="0.28" fill="#ffffff" />
        <path d="M23.5 24.5 Q26.8 22.9 29.7 24.7" fill="none" stroke="#18181b" strokeWidth="1.2" strokeLinecap="round" />
        <path d="M34.3 24.7 Q37.2 22.9 40.5 24.5" fill="none" stroke="#18181b" strokeWidth="1.2" strokeLinecap="round" />
        <path d="M23.6 21.8 Q26.8 20.6 29.8 22.0" fill="none" stroke={isMale ? '#18181b' : '#2a1d17'} strokeWidth="1.05" strokeLinecap="round" />
        <path d="M34.2 22.0 Q37.2 20.6 40.4 21.8" fill="none" stroke={isMale ? '#18181b' : '#2a1d17'} strokeWidth="1.05" strokeLinecap="round" />

        {/* Signature Headgear, Hair Bangs & Weapons */}
        {id === 'mitena' && (
          <>
            <path d="M19 25 Q20 12 32 10 Q44 12 45 25 L41 18 Q32 14 23 18 Z" fill="#e6dbb6" />
            <path d="M19 22 L17 48 M45 22 L47 48" stroke="#e6dbb6" strokeWidth="2.1" strokeLinecap="round" />
            <path d="M20 18 L17 7 L23 14 L26 4 L29 13 L32 2 L35 13 L38 4 L41 14 L47 7 L44 18 L43 26 L41 19 L32 16 L23 19 L21 26 Z" fill="#828d96" stroke="#cbd5e1" strokeWidth="0.6" />
            <polygon points="32,12 34,15 32,18 30,15" fill="#111827" />
            <line x1="53" y1="60" x2="55" y2="20" stroke="#64748b" strokeWidth="2.0" />
            <path d="M49 24 L55 21 L61 24 M55 21 L52 15 L55 8 L58 15 Z" fill="none" stroke="#94a3b8" strokeWidth="1.0" />
            <circle cx="55" cy="15.5" r="1.4" fill="#6ee7b7" />
          </>
        )}

        {id === 'danaya' && (
          <>
            <path d="M19 25 Q20 12 32 10 Q44 12 45 25 L41 18 Q32 14 23 18 Z" fill="#382015" />
            <path d="M20 18 L32 12 L44 18" fill="none" stroke="#f59e0b" strokeWidth="2" />
            <polygon points="32,9 35,14.5 32,20 29,14.5" fill="#22c55e" stroke="#fef08a" strokeWidth="0.6" />
          </>
        )}

        {id === 'alena' && (
          <>
            <path d="M19 25 Q20 12 32 10 Q44 12 45 25 L41 18 Q32 14 23 18 Z" fill="#4a2b18" />
            <path d="M20 19 Q26 11 32 16 Q38 11 44 19 L43 25 L39 19 L32 18 L25 19 L21 25 Z" fill="#cbd5e1" stroke="#64748b" strokeWidth="0.6" />
            <ellipse cx="32" cy="16" rx="2.1" ry="2.8" fill="#16a34a" stroke="#dcfce7" strokeWidth="0.6" />
          </>
        )}

        {id === 'amihan' && (
          <>
            <path d="M19 25 Q20 12 32 10 Q44 12 45 25 L41 18 Q32 14 23 18 Z" fill="#2b1911" />
            <path d="M20 19 Q32 13 44 19" fill="none" stroke="#d9e2ec" strokeWidth="1.8" />
            <path d="M20 20 L13 5 L22 17 L19 26 Z" fill="#d9e2ec" stroke="#93c5fd" strokeWidth="0.6" />
            <path d="M44 20 L51 5 L42 17 L45 26 Z" fill="#d9e2ec" stroke="#93c5fd" strokeWidth="0.6" />
            <circle cx="32" cy="14.5" r="2.2" fill="#1d4ed8" stroke="#e2e8f0" strokeWidth="0.7" />
          </>
        )}

        {id === 'pirena' && (
          <>
            <path d="M19 25 Q20 11 32 9 Q44 11 45 25 L41 18 Q32 14 23 18 Z" fill="#c92e4e" />
            <path d="M21 17 Q32 13 43 17 L41 13 L37 14 L32 8 L27 14 L23 13 Z" fill="#d4af37" stroke="#fef08a" strokeWidth="0.55" />
            <circle cx="32" cy="12" r="1.4" fill="#9e131c" />
          </>
        )}

        {id === 'minea' && (
          <>
            <path d="M19 25 Q20 12 32 10 Q44 12 45 25 L41 18 Q32 14 23 18 Z" fill="#473223" />
            <path d="M20 18 L25 8 L32 4 L39 8 L44 18 Z" fill="#f59e0b" stroke="#fef08a" strokeWidth="0.7" />
            <circle cx="25" cy="13" r="1.7" fill="#ef4444" />
            <circle cx="30" cy="10" r="1.7" fill="#06b6d4" />
            <circle cx="34" cy="10" r="1.7" fill="#93c5fd" />
            <circle cx="39" cy="13" r="1.7" fill="#22c55e" />
          </>
        )}

        {id === 'cassiopea' && (
          <>
            <circle cx="32" cy="23" r="17" fill="none" stroke="#f59e0b" strokeWidth="1.4" strokeOpacity="0.9" />
            <path d="M19 26 Q20 11 32 9 Q44 11 45 26 L41 18 Q32 14 23 18 Z" fill="#43266e" />
            <polygon points="32,14 35,18.5 32,23 29,18.5" fill="#e879f9" stroke="#fae8ff" strokeWidth="0.5" />
          </>
        )}

        {id === 'gargan' && (
          <>
            <path d="M18 24 Q20 11 32 9 Q44 11 46 24 L42 18 Q32 14 22 18 Z" fill="#181226" />
            <path d="M18 19 L5 6 L13 24 Z" fill="#9333ea" stroke="#d8b4fe" strokeWidth="0.6" />
            <path d="M46 19 L59 6 L51 24 Z" fill="#9333ea" stroke="#d8b4fe" strokeWidth="0.6" />
            <path d="M21 19 L32 15 L43 19" fill="none" stroke="#9333ea" strokeWidth="1.6" />
          </>
        )}

        {id === 'adhara' && (
          <>
            <path d="M19 25 Q20 11 32 8 Q44 11 45 25 L41 17 Q32 13 23 17 Z" fill="#0d292d" />
            <path d="M20 18 Q32 11 44 18" fill="none" stroke="#14b8a6" strokeWidth="1.8" />
            <polygon points="32,8 35,14 32,20 29,14" fill="#2dd4bf" stroke="#ccfbf1" strokeWidth="0.6" />
          </>
        )}

        {id === 'avria' && (
          <>
            <circle cx="32" cy="23" r="16" fill="none" stroke="#9333ea" strokeWidth="1.2" strokeOpacity="0.78" />
            <path d="M19 25 Q20 11 32 9 Q44 11 45 25 L41 17 Q32 13 23 17 Z" fill="#1d0b14" />
            <path d="M21 16 L15 5 L27 12 L32 3 L37 12 L49 5 L43 16 Z" fill="#e11d48" stroke="#fecdd3" strokeWidth="0.6" />
          </>
        )}

        {id === 'ether' && (
          <>
            <g opacity="0.48" stroke="#d8b4fe" strokeWidth="0.6" fill="none">
              <polygon points="15,49 18,45 21,49 18,53" />
              <polygon points="21,54 24,50 27,54 24,58" />
              <polygon points="43,49 46,45 49,49 46,53" />
              <polygon points="37,54 40,50 43,54 40,58" />
            </g>
            <path d="M19 25 Q20 11 32 9 Q44 11 45 25 L41 17 Q32 13 23 17 Z" fill="#240d3d" />
            <path d="M18 20 Q10 9 24 6 Q32 3 40 6 Q54 9 46 20" fill="none" stroke="#a855f7" strokeWidth="2.4" />
            <polygon points="32,8 35,14 32,20 29,14" fill="#c084fc" stroke="#f3e8ff" strokeWidth="0.55" />
          </>
        )}

        {id === 'emre' && (
          <>
            <circle cx="32" cy="24" r="18" fill="none" stroke="#facc15" strokeWidth="2" />
            <path d="M19 23 Q22 11 32 9 Q42 11 45 23 L40 17 L24 17 Z" fill="#fde68a" />
            <path d="M23 15 L32 3 L41 15 Z" fill="#facc15" stroke="#fef9c3" strokeWidth="0.6" />
          </>
        )}

        {id === 'arde' && (
          <>
            <path d="M18 24 L20 12 L32 9 L44 12 L46 24 L42 18 L22 18 Z" fill="#2a140d" />
            <path d="M18 19 L5 6 L12 24 Z" fill="#f97316" stroke="#fed7aa" strokeWidth="0.6" />
            <path d="M46 19 L59 6 L52 24 Z" fill="#f97316" stroke="#fed7aa" strokeWidth="0.6" />
          </>
        )}

        {id === 'haliya' && (
          <>
            <path d="M19 20 A13 13 0 0 1 45 20 L40 20 A8 8 0 0 0 24 20 Z" fill="#4e7a78" stroke="#d6cca9" strokeWidth="0.7" />
            <circle cx="24" cy="14" r="1.2" fill="#67b8b4" />
            <circle cx="28" cy="10.5" r="1.3" fill="#67b8b4" />
            <circle cx="32" cy="9.2" r="1.4" fill="#67b8b4" />
            <circle cx="36" cy="10.5" r="1.3" fill="#67b8b4" />
            <circle cx="40" cy="14" r="1.2" fill="#67b8b4" />
            <path d="M19 25 Q20 12 32 10 Q44 12 45 25 L41 18 Q32 14 23 18 Z" fill="#18151b" />
            <path d="M20 22 Q26 17 32 19 Q38 17 44 22" fill="none" stroke="#4e7a78" strokeWidth="1.5" />
            <circle cx="32" cy="19.2" r="1.3" fill="#67b8b4" />
            <line x1="19.6" y1="30" x2="18.8" y2="39" stroke="#4e7a78" strokeWidth="1.3" strokeLinecap="round" />
            <line x1="44.4" y1="30" x2="45.2" y2="39" stroke="#4e7a78" strokeWidth="1.3" strokeLinecap="round" />
          </>
        )}

        {id === 'agua' && (
          <>
            <path d="M19 25 Q20 12 32 10 Q44 12 45 25 L41 18 Q32 14 23 18 Z" fill="#2b1911" />
            <path d="M21 16 Q26.5 14 32 18.5 Q37.5 14 43 16" fill="none" stroke="#84cc16" strokeWidth="1.6" />
            <circle cx="24" cy="15.5" r="1.2" fill="#fef08a" />
            <circle cx="28" cy="16.5" r="1.2" fill="#fef08a" />
            <circle cx="32" cy="18.8" r="1.4" fill="#fef08a" />
            <circle cx="36" cy="16.5" r="1.2" fill="#fef08a" />
            <circle cx="40" cy="15.5" r="1.2" fill="#fef08a" />
          </>
        )}

        {id === 'alipato' && (
          <>
            <path d="M18 24 Q20 11 32 9 Q44 11 46 24 L42 17 Q32 13 22 17 Z" fill="#3a0d09" />
            <path d="M19 18 L11 4 L25 12 L32 3 L39 12 L53 4 L45 18 Z" fill="#ff5a1f" stroke="#fde047" strokeWidth="0.65" />
            <polygon points="32,10 35,15.5 32,21 29,15.5" fill="#fb923c" />
          </>
        )}

        {id === 'sari_a' && (
          <>
            <path d="M19 25 Q20 12 32 10 Q44 12 45 25 L41 18 Q32 14 23 18 Z" fill="#321e13" />
            <path d="M20 18 Q32 10 44 18" fill="none" stroke="#d97706" strokeWidth="1.9" />
            <path d="M21 15 L17 7 L26 12 Z" fill="#b45309" stroke="#fde047" strokeWidth="0.5" />
            <path d="M43 15 L47 7 L38 12 Z" fill="#b45309" stroke="#fde047" strokeWidth="0.5" />
            <polygon points="32,9 35,14.5 32,20 29,14.5" fill="#d97706" stroke="#fef08a" strokeWidth="0.6" />
          </>
        )}

        {id === 'avilan' && (
          <>
            <path d="M18 23 Q21 11 32 9 Q43 11 46 23 L41 17 Q32 13 23 17 Z" fill="#0f172a" />
            <path d="M20 19 L9 6 L19 15 Z" fill="#38bdf8" stroke="#e0f2fe" strokeWidth="0.6" />
            <path d="M44 19 L55 6 L45 15 Z" fill="#38bdf8" stroke="#e0f2fe" strokeWidth="0.6" />
            <polygon points="32,8 35.5,14 32,19.5 28.5,14" fill="#38bdf8" stroke="#e0f2fe" strokeWidth="0.6" />
          </>
        )}

        {id === 'lavanea' && (
          <>
            <circle cx="32" cy="23" r="16" fill="none" stroke="#f97316" strokeWidth="1.3" strokeOpacity="0.82" />
            <path d="M19 25 Q20 11 32 9 Q44 11 45 25 L41 18 Q32 14 23 18 Z" fill="#431407" />
            <path d="M20 18 L13 6 L26 13 L32 3 L38 13 L51 6 L44 18 Z" fill="#fb923c" stroke="#fef08a" strokeWidth="0.6" />
            <polygon points="32,9 35,14.5 32,20 29,14.5" fill="#f97316" stroke="#fef08a" strokeWidth="0.6" />
          </>
        )}

        {id === 'celebes' && (
          <>
            <circle cx="32" cy="23" r="16" fill="none" stroke="#38bdf8" strokeWidth="1.3" strokeOpacity="0.82" />
            <path d="M19 25 Q20 11 32 9 Q44 11 45 25 L41 18 Q32 14 23 18 Z" fill="#0c2438" />
            <path d="M20 18 L14 8 L25 14 L32 6 L39 14 L50 8 L44 18 Z" fill="#0ea5e9" stroke="#e0f2fe" strokeWidth="0.65" />
            <polygon points="32,8 35,14 32,20 29,14" fill="#e0f2fe" stroke="#38bdf8" strokeWidth="0.6" />
          </>
        )}

        {id === 'harahem' && (
          <>
            <path d="M18 24 Q20 11 32 9 Q44 11 46 24 L42 17 Q32 13 22 17 Z" fill="#2b1b12" />
            {/* Curved Ram/Antelope horns */}
            <path d="M20 20 Q12 14 8 7 Q14 6 18 17 Z" fill="#b45309" stroke="#facc15" strokeWidth="0.6" />
            <path d="M44 20 Q52 14 56 7 Q50 6 46 17 Z" fill="#b45309" stroke="#facc15" strokeWidth="0.6" />
            {/* Gold Brow Circlet */}
            <path d="M21 18 L32 14 L43 18" fill="none" stroke="#eab308" strokeWidth="1.8" />
            {/* Center Forehead Jewel */}
            <polygon points="32,10 35,15 32,20 29,15" fill="#facc15" stroke="#78350f" strokeWidth="0.5" />
          </>
        )}

        {id === 'erenea' && (
          <>
            <circle cx="32" cy="23" r="16" fill="none" stroke="#bae6fd" strokeWidth="1.3" strokeOpacity="0.85" />
            <path d="M19 25 Q20 11 32 9 Q44 11 45 25 L41 17 Q32 13 23 17 Z" fill="#d8ecfa" />
            <path d="M20 19 L8 7 L18 22 Z" fill="#e0f2fe" stroke="#7dd3fc" strokeWidth="0.6" />
            <path d="M44 19 L56 7 L46 22 Z" fill="#e0f2fe" stroke="#7dd3fc" strokeWidth="0.6" />
            <polygon points="32,8 35,14 32,19.5 29,14" fill="#7dd3fc" stroke="#ffffff" strokeWidth="0.6" />
          </>
        )}

        {id === 'lira' && (
          <>
            <path d="M19 25 Q20 12 32 10 Q44 12 45 25 L41 18 Q32 14 23 18 Z" fill="#162133" />
            <path d="M20 18 L11 10 L21 15 L32 11 L43 15 L53 10 L44 18" fill="none" stroke="#facc15" strokeWidth="1.6" />
            <path d="M21 18 L10 9 L19 21 Z" fill="#7dd3fc" stroke="#fef08a" strokeWidth="0.5" />
            <path d="M43 18 L54 9 L45 21 Z" fill="#7dd3fc" stroke="#fef08a" strokeWidth="0.5" />
            <polygon points="32,8 35,14 32,20 29,14" fill="#38bdf8" stroke="#fef08a" strokeWidth="0.6" />
          </>
        )}

        {id === 'mira' && (
          <>
            <path d="M19 25 Q20 11 32 9 Q44 11 45 25 L41 18 Q32 14 23 18 Z" fill="#4c1015" />
            <path d="M21 18 L15 7 L26 14 L32 5 L38 14 L49 7 L43 18 Z" fill="#ef4444" stroke="#facc15" strokeWidth="0.6" />
            <polygon points="32,9 35,14.5 32,20 29,14.5" fill="#fb923c" stroke="#fef08a" strokeWidth="0.6" />
          </>
        )}
      </svg>
    </div>
  );
};
