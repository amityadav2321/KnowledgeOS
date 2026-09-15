export default function Page({ title, intro, children }) {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-10">
      <div className="relative mb-7 overflow-hidden rounded-[2rem] border border-slate-200 bg-white px-6 py-7 shadow-[0_20px_60px_-35px_rgba(15,23,42,0.3)] sm:px-9 sm:py-9">
        <div className="absolute -right-20 -top-24 h-64 w-64 rounded-full bg-teal-100/70 blur-3xl" />
        <div className="absolute -bottom-28 left-1/3 h-52 w-52 rounded-full bg-cyan-50 blur-3xl" />

        <div className="relative">
          <div className="mb-4 inline-flex items-center rounded-full border border-teal-100 bg-teal-50 px-3.5 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.18em] text-teal-700">
            KnowledgeOS / {title}
          </div>

          <h1 className="mb-3 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl md:text-5xl">
            {title}
          </h1>

          <p className="max-w-3xl text-sm leading-7 text-slate-500 sm:text-base sm:leading-8">
            {intro}
          </p>
        </div>
      </div>

      {children}
    </main>
  );
}
