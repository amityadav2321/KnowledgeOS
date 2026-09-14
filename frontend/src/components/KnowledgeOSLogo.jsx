export default function KnowledgeOSLogo({ compact = false, className = "" }) {
  return <div className={`inline-flex items-center gap-3 ${className}`} aria-label="KnowledgeOS">
    <svg viewBox="0 0 44 44" className="h-10 w-10" role="img" aria-hidden="true">
      <rect width="44" height="44" rx="12" fill="#0f766e" />
      <path d="M13 11v22M14 23l13-12M14 23l13 10M27 11v22" stroke="white" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="31" cy="11" r="3" fill="#99f6e4" /><circle cx="31" cy="33" r="3" fill="#99f6e4" />
    </svg>
    {!compact && <span className="text-xl font-extrabold tracking-tight text-slate-900">KnowledgeOS</span>}
  </div>;
}
