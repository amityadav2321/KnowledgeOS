export default function Page({ title, intro, children }) {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-10">
      <div className="relative mb-8 overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-[0_24px_70px_-40px_rgba(15,23,42,0.35)]">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_88%_12%,rgba(20,184,166,0.13),transparent_34%),radial-gradient(circle_at_55%_120%,rgba(34,211,238,0.08),transparent_35%)]" />
        <div className="absolute right-0 top-0 h-1 w-40 bg-gradient-to-r from-cyan-400 via-emerald-500 to-teal-600" />
        <div className="relative px-6 py-7 sm:px-9 sm:py-9">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-teal-100 bg-teal-50 px-3.5 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.18em] text-teal-700">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            KnowledgeOS / {title}
          </div>
          <h1 className="mb-3 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl md:text-5xl">{title}</h1>
          <p className="max-w-3xl text-sm leading-7 text-slate-500 sm:text-base sm:leading-8">{intro}</p>
        </div>
      </div>
      {children}
    </main>
  );
}
