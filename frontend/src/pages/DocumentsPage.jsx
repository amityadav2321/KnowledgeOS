import { useMemo, useState } from "react";
import { Search, FileText, BookOpen } from "lucide-react";

import Page from "../components/Page";
import { documents, departments } from "../data/documents";

export default function DocumentsPage() {
  const [query, setQuery] = useState("");
  const [dept, setDept] = useState("All");

  const shown = useMemo(() => {
    return documents.filter(
      (document) =>
        (dept === "All" || document.department === dept) &&
        document.title
          .toLowerCase()
          .includes(query.toLowerCase())
    );
  }, [dept, query]);

  return (
    <Page
      title="Document Repository"
      intro="Browse the 23 enterprise documents and open the original PDF."
    >
      <div className="toolbar">
        <div className="search">
          <Search size={17} />

          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search document title"
          />
        </div>

        <div className="filters">
          {departments.map((department) => (
            <button
              key={department}
              onClick={() => setDept(department)}
              className={
                dept === department ? "chosen" : ""
              }
            >
              {department}
            </button>
          ))}
        </div>
      </div>

      <p className="result-count">
        {shown.length} documents
      </p>

      <div className="doc-grid">
        {shown.map((document) => (
          <article
            className="doc-card"
            key={document.id}
          >
            <div className="doc-top">
              <div className="file-icon">
                <FileText size={20} />
              </div>

              <span
                className={
                  "tag " +
                  document.department.toLowerCase()
                }
              >
                {document.department}
              </span>
            </div>

            <h3>{document.title}</h3>

            <div className="doc-info">
              <span>
                Version {document.version}
              </span>

              <span>{document.category}</span>
            </div>

            <p>{document.owner}</p>

            <a
              href={`/documents/${document.file}`}
              target="_blank"
              rel="noreferrer"
            >
              <BookOpen size={15} />
              Read document
            </a>
          </article>
        ))}
      </div>
    </Page>
  );
}