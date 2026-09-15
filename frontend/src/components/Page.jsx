export default function Page({ title, intro, children }) {
  const showHeading = Boolean(title && title !== "KnowledgeOS");
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-7 sm:px-6 sm:py-10">
      {showHeading && (
        <div className="kos-page-heading mb-8">
          <div className="kos-eyebrow"><span /> KnowledgeOS</div>
          <h1>{title}</h1>
          {intro && <p>{intro}</p>}
        </div>
      )}
      {children}
    </main>
  );
}
