import { useMemo, useState } from "react";
import {
  Search,
  FileText,
  BookOpen,
  FolderOpen,
} from "lucide-react";

import Page from "../components/Page";
import { documents, departments } from "../data/documents";

export default function DocumentsPage() {
  const [query, setQuery] = useState("");
  const [dept, setDept] = useState("All");

  const shown = useMemo(() => {
    return documents.filter(
      (document) =>
        (dept === "All" ||
          document.department === dept) &&
        document.title
          .toLowerCase()
          .includes(query.toLowerCase())
    );
  }, [query, dept]);

  return (
    <Page
      title="Document Repository"
      intro="Explore enterprise policies, procedures, guidelines, and knowledge assets."
    >
      <div className="space-y-8">
        {/* Search + Filters */}

        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-5 py-4 lg:w-96">
              <Search className="h-5 w-5 text-slate-400" />

              <input
                value={query}
                onChange={(e) =>
                  setQuery(e.target.value)
                }
                placeholder="Search documents..."
                className="w-full bg-transparent outline-none"
              />
            </div>

            <div className="flex flex-wrap gap-3">
              {departments.map((department) => (
                <button
                  key={department}
                  onClick={() => setDept(department)}
                  className={`rounded-full px-4 py-2 text-sm font-semibold transition-all duration-300 ${
                    dept === department
                      ? "bg-emerald-600 text-white shadow-lg"
                      : "border border-slate-200 bg-white hover:border-emerald-600 hover:text-emerald-600"
                  }`}
                >
                  {department}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Statistics */}

        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold">
              Documents
            </h2>

            <p className="text-slate-500">
              {shown.length} document
              {shown.length !== 1 && "s"} found
            </p>
          </div>

          <div className="hidden rounded-2xl border border-slate-200 bg-white px-5 py-3 shadow-sm md:flex md:items-center md:gap-3">
            <FolderOpen className="text-emerald-600" />

            <span className="font-medium">
              Enterprise Knowledge Base
            </span>
          </div>
        </div>

        {/* Document Grid */}

        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {shown.map((document) => (
            <article
              key={document.id}
              className="
                group
                rounded-3xl
                border
                border-slate-200
                bg-white
                p-6
                shadow-sm
                transition-all
                duration-300
                hover:-translate-y-2
                hover:shadow-2xl
              "
            >
              <div className="flex items-start justify-between">
                <div
                  className="
                    flex
                    h-14
                    w-14
                    items-center
                    justify-center
                    rounded-2xl
                    bg-emerald-100
                  "
                >
                  <FileText className="h-7 w-7 text-emerald-600" />
                </div>

                <span
                  className="
                    rounded-full
                    bg-slate-100
                    px-3
                    py-1
                    text-xs
                    font-semibold
                    text-slate-600
                  "
                >
                  {document.department}
                </span>
              </div>

              <h3 className="mt-6 text-xl font-bold">
                {document.title}
              </h3>

              <div className="mt-4 flex flex-wrap gap-2">
                <span className="rounded-lg bg-slate-100 px-3 py-1 text-xs">
                  Version {document.version}
                </span>

                <span className="rounded-lg bg-slate-100 px-3 py-1 text-xs">
                  {document.category}
                </span>
              </div>

              <p className="mt-4 text-sm text-slate-500">
                {document.owner}
              </p>

              <a
                href={`/documents/${document.file}`}
                target="_blank"
                rel="noreferrer"
                className="
                  mt-6
                  inline-flex
                  items-center
                  gap-2
                  rounded-xl
                  bg-emerald-600
                  px-4
                  py-3
                  text-sm
                  font-semibold
                  text-white
                  transition-all
                  hover:scale-105
                "
              >
                <BookOpen size={16} />
                Read Document
              </a>
            </article>
          ))}
        </div>

        {!shown.length && (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <FileText className="mx-auto mb-4 h-10 w-10 text-slate-400" />

            <h3 className="text-xl font-semibold">
              No documents found
            </h3>

            <p className="mt-2 text-slate-500">
              Try changing your search or filter.
            </p>
          </div>
        )}
      </div>
    </Page>
  );
}