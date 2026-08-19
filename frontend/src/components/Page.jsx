export default function Page({
  title,
  intro,
  children,
}) {
  return (
    <main className="mx-auto max-w-7xl px-6 py-10">
      <div className="mb-10 rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mb-3 inline-flex items-center rounded-full bg-teal-50 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-teal-700">
          KnowledgeOS / {title}
        </div>

        <h1 className="mb-4 text-4xl font-extrabold tracking-tight text-slate-900 md:text-5xl">
          {title}
        </h1>

        <p className="max-w-3xl text-lg leading-8 text-slate-600">
          {intro}
        </p>
      </div>

      {children}
    </main>
  );
}