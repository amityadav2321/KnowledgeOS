export default function Page({ title, intro, children }) {
  return (
    <main>
      <div className="page-title">
        <div className="eyebrow">
          KnowledgeOS / {title}
        </div>

        <h1>{title}</h1>

        <p>{intro}</p>
      </div>

      {children}
    </main>
  );
}