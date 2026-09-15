export default function KnowledgeOSLogo({ compact = false, className = "" }) {
  return (
    <div className={`inline-flex items-center gap-3 ${className}`} aria-label="KnowledgeOS">
      <span className="kos-logo-mark" aria-hidden="true">
        <svg viewBox="0 0 64 64" className="h-10 w-10 sm:h-11 sm:w-11" role="img">
          <defs>
            <linearGradient id="kos-logo-gradient" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="currentColor" />
              <stop offset="100%" stopColor="var(--kos-logo-accent, #39e6c0)" />
            </linearGradient>
          </defs>
          <circle cx="32" cy="32" r="29" fill="var(--kos-logo-bg, #0a111d)" stroke="url(#kos-logo-gradient)" strokeWidth="2" />
          <circle cx="32" cy="32" r="23" fill="none" stroke="currentColor" strokeOpacity=".22" />
          <path d="M19 23c4-5 10-7 14-4v23c-4-3-9-2-14 2V23Z" fill="none" stroke="url(#kos-logo-gradient)" strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M45 23c-4-5-10-7-14-4v23c4-3 9-2 14 2V23Z" fill="none" stroke="url(#kos-logo-gradient)" strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M32 25v18" stroke="url(#kos-logo-gradient)" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="39" cy="20" r="3" fill="var(--kos-logo-accent, #39e6c0)" />
          <circle cx="45" cy="27" r="2.4" fill="currentColor" />
          <circle cx="39" cy="34" r="2.4" fill="currentColor" />
          <path d="M39 20l6 7-6 7" fill="none" stroke="currentColor" strokeWidth="1.5" opacity=".7" />
          <path d="M26 31c2-3 5-4 8-2" fill="none" stroke="var(--kos-logo-accent, #39e6c0)" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      </span>
      {!compact && <span className="text-xl font-extrabold tracking-tight text-slate-100">KnowledgeOS</span>}
    </div>
  );
}
