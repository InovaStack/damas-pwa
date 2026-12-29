import React from 'react';

export function WhiteShieldEmblem({ isKing }: { isKing: boolean }) {
  if (isKing) {
    return (
      <svg viewBox="0 0 36 36" className="piece-emblem" aria-hidden="true">
        <defs>
          <linearGradient id="wkGold" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fef08a" />
            <stop offset="55%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#b45309" />
          </linearGradient>
        </defs>
        <path
          d="M7 25h22v3.5H7V25zm0-2.5L9.5 11l5.5 5 3-7 3 7 5.5-5L29 22.5H7z"
          fill="url(#wkGold)"
          stroke="#78350f"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <circle cx="18" cy="18.5" r="2.2" fill="#38bdf8" stroke="#fef08a" strokeWidth="0.8" />
        <circle cx="11.5" cy="19.5" r="1.4" fill="#ef4444" />
        <circle cx="24.5" cy="19.5" r="1.4" fill="#ef4444" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 36 36" className="piece-emblem" aria-hidden="true">
      <defs>
        <linearGradient id="wsRim" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fde68a" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>
        <linearGradient id="wsInner" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#dbe4f0" />
        </linearGradient>
      </defs>
      <path
        d="M18 5.5L28 9.5v8.2c0 6.2-4.2 10.6-10 12.8-5.8-2.2-10-6.6-10-12.8V9.5L18 5.5z"
        fill="url(#wsRim)"
        stroke="#78350f"
        strokeWidth="1.1"
      />
      <path
        d="M18 8.2L25.4 11.2v6.4c0 4.8-3.1 8.2-7.4 10-4.3-1.8-7.4-5.2-7.4-10v-6.4L18 8.2z"
        fill="url(#wsInner)"
      />
      <path d="M18 8.2v19.4" stroke="#cbd5e1" strokeWidth="1" opacity="0.7" />
    </svg>
  );
}

export function BlackCrestEmblem({ isKing }: { isKing: boolean }) {
  if (isKing) {
    return (
      <svg viewBox="0 0 36 36" className="piece-emblem" aria-hidden="true">
        <defs>
          <linearGradient id="bkSteel" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#94a3b8" />
            <stop offset="55%" stopColor="#475569" />
            <stop offset="100%" stopColor="#1e293b" />
          </linearGradient>
        </defs>
        {/* Elmo com chifres estilo Cavaleiro / P.E.K.K.A */}
        <path
          d="M8.5 13C6.5 9.5 7 6.5 9.5 5c0 3 1.5 5 3.5 6.2M27.5 13c2-3.5 1.5-6.5-1-8 0 3-1.5 5-3.5 6.2"
          fill="#cbd5e1"
          stroke="#0f172a"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
        <path
          d="M11 12.5c0-2.5 3.1-4.2 7-4.2s7 1.7 7 4.2v8.2c0 4.4-3.1 7.6-7 9-3.9-1.4-7-4.6-7-9v-8.2z"
          fill="url(#bkSteel)"
          stroke="#0f172a"
          strokeWidth="1.2"
        />
        <path d="M13 17.5h10M18 14v12" stroke="#38bdf8" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 36 36" className="piece-emblem" aria-hidden="true">
      <defs>
        <linearGradient id="bsRim" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#64748b" />
          <stop offset="100%" stopColor="#1e293b" />
        </linearGradient>
        <linearGradient id="bsCore" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#3b82f6" />
          <stop offset="100%" stopColor="#1e3a8a" />
        </linearGradient>
      </defs>
      <path
        d="M18 5.8L27.5 9.6v8c0 6-4 10.2-9.5 12.4-5.5-2.2-9.5-6.4-9.5-12.4v-8L18 5.8z"
        fill="url(#bsRim)"
        stroke="#0f172a"
        strokeWidth="1.1"
      />
      <path
        d="M18 9l6.2 2.6v5.8c0 4.2-2.6 7.2-6.2 8.8-3.6-1.6-6.2-4.6-6.2-8.8v-5.8L18 9z"
        fill="url(#bsCore)"
      />
      <path d="M18 11.5l2.8 4.8-2.8 4.8-2.8-4.8z" fill="#93c5fd" opacity="0.85" />
    </svg>
  );
}

export function VikingAvatarIcon() {
  return (
    <svg viewBox="0 0 40 40" className="vs-avatar-svg" aria-hidden="true">
      <defs>
        <linearGradient id="vikBg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1e3a8a" />
          <stop offset="100%" stopColor="#0f172a" />
        </linearGradient>
        <linearGradient id="vikHelm" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#cbd5e1" />
          <stop offset="100%" stopColor="#475569" />
        </linearGradient>
      </defs>
      <circle cx="20" cy="20" r="19" fill="url(#vikBg)" />
      {/* Chifres */}
      <path
        d="M9 17C5.5 13 5.5 8.5 8.5 6.5c0 3.5 2 5.8 4.5 7M31 17c3.5-4 3.5-8.5.5-10.5 0 3.5-2 5.8-4.5 7"
        fill="#f1f5f9"
        stroke="#334155"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      {/* Rosto & Barba */}
      <circle cx="20" cy="22" r="8.5" fill="#f5c69c" />
      <path
        d="M11.5 22c0 6.5 3.8 11.5 8.5 11.5s8.5-5 8.5-11.5c-2.5 1.5-5 2-8.5 2s-6-.5-8.5-2z"
        fill="#c26a2b"
      />
      {/* Bigode */}
      <path d="M14.5 23.5c2-1.5 4.2-1.2 5.5 0 1.3-1.2 3.5-1.5 5.5 0-1.5 1.8-3.8 2-5.5 1-1.7 1-4 .8-5.5-1z" fill="#9a4b16" />
      {/* Olhos */}
      <circle cx="17" cy="20" r="1.1" fill="#1e293b" />
      <circle cx="23" cy="20" r="1.1" fill="#1e293b" />
      {/* Capacete */}
      <path
        d="M11.5 18.5c0-5 3.8-8.5 8.5-8.5s8.5 3.5 8.5 8.5H11.5z"
        fill="url(#vikHelm)"
        stroke="#1e293b"
        strokeWidth="1.2"
      />
      <rect x="18.6" y="10" width="2.8" height="9" rx="1" fill="#94a3b8" />
    </svg>
  );
}

export function PlayerShieldAvatarIcon() {
  return (
    <svg viewBox="0 0 40 40" className="vs-avatar-svg" aria-hidden="true">
      <defs>
        <linearGradient id="plBg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#64748b" />
          <stop offset="100%" stopColor="#334155" />
        </linearGradient>
        <linearGradient id="plShield" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#cbd5e1" />
        </linearGradient>
      </defs>
      <circle cx="20" cy="20" r="19" fill="url(#plBg)" />
      <path
        d="M20 8.5L30 12.5v8.2c0 6.2-4.2 10.6-10 12.8-5.8-2.2-10-6.6-10-12.8v-8.2L20 8.5z"
        fill="url(#plShield)"
        stroke="#475569"
        strokeWidth="1.5"
      />
      <path d="M20 10.5v20.8" stroke="#94a3b8" strokeWidth="1.2" opacity="0.6" />
    </svg>
  );
}
