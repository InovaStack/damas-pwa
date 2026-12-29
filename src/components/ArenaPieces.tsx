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

export function DockNovoIcon() {
  return (
    <svg viewBox="0 0 28 28" className="dock-svg" aria-hidden="true">
      <defs>
        <linearGradient id="dnGold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fef9c3" />
          <stop offset="100%" stopColor="#f59e0b" />
        </linearGradient>
      </defs>
      <path
        d="M21 12.5a7.5 7.5 0 1 1-2.6-5.7"
        fill="none"
        stroke="#0f172a"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path
        d="M21 12.5a7.5 7.5 0 1 1-2.6-5.7"
        fill="none"
        stroke="url(#dnGold)"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M15.5 4.2l5.6 2.8-4.7 3.8z"
        fill="url(#dnGold)"
        stroke="#0f172a"
        strokeWidth="1"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function DockDesfazerIcon() {
  return (
    <svg viewBox="0 0 28 28" className="dock-svg" aria-hidden="true">
      <defs>
        <linearGradient id="ddGold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fef3c7" />
          <stop offset="100%" stopColor="#fbbf24" />
        </linearGradient>
      </defs>
      <path
        d="M9.5 11.5h6.2a5.3 5.3 0 0 1 0 10.6H12"
        fill="none"
        stroke="#451a03"
        strokeWidth="4.6"
        strokeLinecap="round"
      />
      <path
        d="M9.5 11.5h6.2a5.3 5.3 0 0 1 0 10.6H12"
        fill="none"
        stroke="url(#ddGold)"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <path
        d="M5.5 11.5l5.4-4.6v9.2z"
        fill="url(#ddGold)"
        stroke="#451a03"
        strokeWidth="1"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function DockDicaIcon() {
  return (
    <svg viewBox="0 0 28 28" className="dock-svg" aria-hidden="true">
      <defs>
        <radialGradient id="bulbGlow" cx="50%" cy="40%" r="55%">
          <stop offset="0%" stopColor="#fef9c3" />
          <stop offset="55%" stopColor="#fde047" />
          <stop offset="100%" stopColor="#d97706" />
        </radialGradient>
      </defs>
      <path
        d="M14 4.5a6.5 6.5 0 0 0-3.8 11.7c.7.5 1.1 1.3 1.2 2.2h5.2c.1-.9.5-1.7 1.2-2.2A6.5 6.5 0 0 0 14 4.5z"
        fill="url(#bulbGlow)"
        stroke="#451a03"
        strokeWidth="1.2"
      />
      <rect x="11.2" y="19" width="5.6" height="2" rx="0.8" fill="#cbd5e1" stroke="#451a03" strokeWidth="0.7" />
      <rect x="11.8" y="21.4" width="4.4" height="2" rx="1" fill="#94a3b8" stroke="#451a03" strokeWidth="0.7" />
      <path d="M12.2 8.2a2.5 2.5 0 0 1 2.2-1.2" fill="none" stroke="#fff" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}

export function DockTemasIcon() {
  return (
    <svg viewBox="0 0 28 28" className="dock-svg" aria-hidden="true">
      <path
        d="M14 5c-5.2 0-9.2 3.8-9.2 8.8 0 4.8 3.9 8.7 8.7 8.7 1 0 1.8-.8 1.8-1.8 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.1 0-.9.8-1.6 1.7-1.6h1.8c3.1 0 5.4-2.3 5.4-5.2C23.2 8.2 19.1 5 14 5z"
        fill="#f5d0a9"
        stroke="#451a03"
        strokeWidth="1.2"
      />
      <circle cx="10.2" cy="12" r="1.6" fill="#ef4444" />
      <circle cx="14" cy="9.4" r="1.6" fill="#facc15" />
      <circle cx="18" cy="11.4" r="1.6" fill="#22c55e" />
      <circle cx="10.8" cy="16.2" r="1.6" fill="#3b82f6" />
      <circle cx="18.2" cy="14.6" r="1.2" fill="#451a03" />
    </svg>
  );
}

export function DockVsIaIcon() {
  return (
    <svg viewBox="0 0 28 28" className="dock-svg" aria-hidden="true">
      {/* Espada 1 */}
      <path d="M7 21l12-12 2.2-2.2-.2 2.6-12 12z" fill="#e2e8f0" stroke="#0f172a" strokeWidth="1" />
      <path d="M7.5 17.5l3 3" stroke="#f59e0b" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M5.8 22.2l2-2" stroke="#b45309" strokeWidth="2.6" strokeLinecap="round" />
      {/* Espada 2 */}
      <path d="M21 21L9 9 6.8 6.8 7 9.4l12 12z" fill="#cbd5e1" stroke="#0f172a" strokeWidth="1" />
      <path d="M20.5 17.5l-3 3" stroke="#f59e0b" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M22.2 22.2l-2-2" stroke="#b45309" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

export function DockEncerrarIcon() {
  return (
    <svg viewBox="0 0 28 28" className="dock-svg" aria-hidden="true">
      <path
        d="M11 6H7.5A2.5 2.5 0 0 0 5 8.5v11A2.5 2.5 0 0 0 7.5 22H11"
        fill="none"
        stroke="#fef2f2"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <path
        d="M16 9.5l5.5 4.5-5.5 4.5M21 14H10.5"
        fill="none"
        stroke="#fde047"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ArenaEmblemIcon({ arenaId }: { arenaId: string }) {
  if (arenaId === 'arena2') {
    return (
      <svg viewBox="0 0 48 48" className="arena-iso-svg" aria-hidden="true">
        <path d="M24 6l14 9v18l-14 9-14-9V15z" fill="#1e40af" stroke="#93c5fd" strokeWidth="1.6" />
        <path d="M24 6l14 9-14 8-14-8z" fill="#60a5fa" />
        <path d="M24 12l5 7-5 7-5-7z" fill="#e0f2fe" />
        <path d="M12 20l4-4v14l-4-2zM36 20l-4-4v14l4-2z" fill="#3b82f6" />
      </svg>
    );
  }
  if (arenaId === 'arena3') {
    return (
      <svg viewBox="0 0 48 48" className="arena-iso-svg" aria-hidden="true">
        <ellipse cx="24" cy="25" rx="14" ry="12" fill="#7c4218" stroke="#f59e0b" strokeWidth="1.8" />
        <ellipse cx="24" cy="21" rx="14" ry="8" fill="#a55b22" stroke="#fde68a" strokeWidth="1.2" />
        <path d="M12 24h24M12 29h24" stroke="#475569" strokeWidth="2.5" />
        <rect x="21" y="21" width="6" height="6" rx="1" fill="#fbbf24" stroke="#451a03" strokeWidth="1" />
      </svg>
    );
  }
  if (arenaId === 'arena4') {
    return (
      <svg viewBox="0 0 48 48" className="arena-iso-svg" aria-hidden="true">
        <path d="M10 35V19l6-5 8 4 8-4 6 5v16l-14 6z" fill="#d97706" stroke="#fef08a" strokeWidth="1.6" />
        <path d="M16 14v19M32 14v19M24 18v21" stroke="#78350f" strokeWidth="1.4" />
        <path d="M14 14l2-6 2 6M30 14l2-6 2 6M21 18l3-7 3 7" fill="#fde047" />
        <rect x="20" y="28" width="8" height="9" rx="4" fill="#451a03" />
      </svg>
    );
  }
  if (arenaId === 'arena5') {
    return (
      <svg viewBox="0 0 48 48" className="arena-iso-svg" aria-hidden="true">
        <path d="M6 20l10-4 8 10 8-10 10 4-6 12-12 8-12-8z" fill="#312e81" stroke="#c084fc" strokeWidth="1.6" />
        <path d="M18 14l6-6 6 6-2 16h-8z" fill="#64748b" stroke="#e2e8f0" strokeWidth="1.2" />
        <circle cx="24" cy="18" r="3" fill="#a855f7" stroke="#f3e8ff" strokeWidth="1" />
      </svg>
    );
  }
  // Arena 1: Pátio Real Isométrico
  return (
    <svg viewBox="0 0 48 48" className="arena-iso-svg" aria-hidden="true">
      <polygon points="24,18 40,26 24,35 8,26" fill="#cbd5e1" stroke="#475569" strokeWidth="1.4" />
      <polygon points="24,18 32,22 24,26 16,22" fill="#2a476e" />
      <polygon points="16,22 24,26 16,30 8,26" fill="#e6dfd1" />
      <polygon points="32,22 40,26 32,30 24,26" fill="#e6dfd1" />
      <polygon points="24,26 32,30 24,35 16,30" fill="#2a476e" />
      {/* Torres */}
      <rect x="8" y="13" width="6" height="12" rx="1" fill="#64748b" stroke="#1e293b" strokeWidth="1" />
      <rect x="34" y="13" width="6" height="12" rx="1" fill="#64748b" stroke="#1e293b" strokeWidth="1" />
      <rect x="21" y="7" width="6" height="11" rx="1" fill="#94a3b8" stroke="#1e293b" strokeWidth="1" />
      <path d="M8 13l3-4 3 4M34 13l3-4 3 4M21 7l3-4 3 4" fill="#1d4ed8" />
      <rect x="20" y="31" width="8" height="7" rx="1" fill="#7c4218" stroke="#f59e0b" strokeWidth="1" />
    </svg>
  );
}

export function HubTabShopIcon() {
  return (
    <svg viewBox="0 0 28 28" className="hub-tab-svg" aria-hidden="true">
      <path d="M5 12h18v10a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V12z" fill="#92400e" stroke="#fde047" strokeWidth="1.5" />
      <path d="M4 12l2-6h16l2 6H4z" fill="#d97706" stroke="#fef08a" strokeWidth="1.4" />
      <circle cx="11" cy="11" r="2.2" fill="#fde047" />
      <circle cx="15" cy="10" r="2.2" fill="#fef08a" />
      <circle cx="18" cy="11.5" r="2" fill="#f59e0b" />
      <rect x="12" y="14" width="4" height="4" rx="1" fill="#fde047" stroke="#451a03" strokeWidth="0.9" />
    </svg>
  );
}

export function HubTabVaultIcon() {
  return (
    <svg viewBox="0 0 28 28" className="hub-tab-svg" aria-hidden="true">
      <rect x="5" y="9" width="18" height="14" rx="3" fill="#78350f" stroke="#94a3b8" strokeWidth="1.8" />
      <path d="M5 14h18" stroke="#cbd5e1" strokeWidth="2.2" />
      <path d="M10 9V6h8v3" fill="none" stroke="#cbd5e1" strokeWidth="1.8" />
      <rect x="12" y="12.5" width="4" height="4.5" rx="1" fill="#fbbf24" stroke="#451a03" strokeWidth="0.8" />
    </svg>
  );
}

export function HubTabProfileIcon() {
  return (
    <svg viewBox="0 0 28 28" className="hub-tab-svg" aria-hidden="true">
      <path d="M6 12C3.5 9.5 4 6 6.5 4.5c0 2.5 1.4 4.2 3.2 5.2M22 12c2.5-2.5 2-6-.5-7.5 0 2.5-1.4 4.2-3.2 5.2" fill="#f8fafc" stroke="#334155" strokeWidth="1.2" />
      <path d="M8 14c0-3.8 2.7-6.5 6-6.5s6 2.7 6 6.5v5.5c0 3-2.7 4.8-6 4.8s-6-1.8-6-4.8V14z" fill="#94a3b8" stroke="#1e293b" strokeWidth="1.4" />
      <rect x="12.8" y="8" width="2.4" height="8" rx="0.8" fill="#fde047" />
      <path d="M10 18h8" stroke="#1e293b" strokeWidth="1.6" />
    </svg>
  );
}
