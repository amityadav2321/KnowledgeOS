import { useEffect, useMemo, useState } from "react";
import {
  Search,
  FileText,
  BookOpen,
  FolderOpen,
  RefreshCw,
} from "lucide-react";

import Page from "../components/Page";

const AI_SERVICE_URL = "http://127.0.0.1:8000";

export default function DocumentsPage() {
  const [documents, setDocuments] = useState([]);
  const [query, setQuery] = useState("");
  const [dept, setDept] = useState("All");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch documents from KnowledgeOS AI service
  const fetchDocuments = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${AI_SERVICE_URL}/knowledge/documents`);

      if (!response.ok) {
        throw new Error("Failed to fetch documents");
      }

      const data = await response.json();

      setDocuments(data.documents || []);
    } catch (err) {
      console.error("Document API error:", err);
      setError("Unable to connect to the Knowledge Repository.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDocuments();
  }, []);

  // Get unique departments
  const departments = useMemo(() => {
    const uniqueDepartments = [
      ...new Set(
        documents.map((document) => document.department).filter(Boolean),
      ),
    ];

    return ["All", ...uniqueDepartments];
  }, [documents]);

  const reliabilityByDocumentId = useMemo(() => {
    const groups = {};

    documents.forEach((document) => {
      if (!groups[document.document_id]) {
        groups[document.document_id] = [];
      }

      groups[document.document_id].push(document);
    });

    const reliability = {};

    Object.entries(groups).forEach(([documentId, versions]) => {
      const activeVersions = versions.filter(
        (document) => document.status?.toLowerCase() === "active",
      );

      const sortedActiveVersions = [...activeVersions].sort((a, b) => {
        const versionA = parseFloat(a.version) || 0;
        const versionB = parseFloat(b.version) || 0;

        return versionB - versionA;
      });

      const latestActiveVersion = sortedActiveVersions[0];

      const multipleActive = activeVersions.length > 1;

      reliability[documentId] = {
        totalVersions: versions.length,
        activeVersions: activeVersions.length,
        multipleActive,
        requiresReview: multipleActive,
        latestActiveVersion: latestActiveVersion?.version || null,
      };
    });

    return reliability;
  }, [documents]);

  // Search + department filtering
  const shown = useMemo(() => {
    return documents.filter((document) => {
      const matchesDepartment = dept === "All" || document.department === dept;

      const searchText = query.toLowerCase();

      const matchesSearch =
        document.title?.toLowerCase().includes(searchText) ||
        document.document_id?.toLowerCase().includes(searchText) ||
        document.document_type?.toLowerCase().includes(searchText);

      return matchesDepartment && matchesSearch;
    });
  }, [documents, query, dept]);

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
                onChange={(e) => setQuery(e.target.value)}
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

        {/* Loading */}

        {loading && (
          <div className="rounded-3xl border border-slate-200 bg-white p-12 text-center shadow-sm">
            <RefreshCw className="mx-auto mb-4 h-10 w-10 animate-spin text-emerald-600" />

            <h3 className="text-xl font-semibold">
              Loading Knowledge Repository...
            </h3>

            <p className="mt-2 text-slate-500">
              Fetching documents from the AI service.
            </p>
          </div>
        )}

        {/* Error */}

        {!loading && error && (
          <div className="rounded-3xl border border-red-200 bg-red-50 p-8 text-center">
            <FileText className="mx-auto mb-4 h-10 w-10 text-red-500" />

            <h3 className="text-xl font-semibold text-red-700">
              Knowledge Repository Unavailable
            </h3>

            <p className="mt-2 text-red-600">{error}</p>

            <button
              onClick={fetchDocuments}
              className="mt-5 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              Try Again
            </button>
          </div>
        )}

        {/* Statistics */}

        {!loading && !error && (
          <>
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold">Documents</h2>

                <p className="text-slate-500">
                  {shown.length} document
                  {shown.length !== 1 && "s"} found
                </p>
              </div>

              <div className="hidden rounded-2xl border border-slate-200 bg-white px-5 py-3 shadow-sm md:flex md:items-center md:gap-3">
                <FolderOpen className="text-emerald-600" />

                <span className="font-medium">
                  {documents.length} Enterprise Documents
                </span>
              </div>
            </div>

            {/* Document Grid */}

            <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              {shown.map((document) => (
                <article
                  key={`${document.document_id}-${document.version}-${document.source_file}`}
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

                  <h3 className="mt-6 text-xl font-bold">{document.title}</h3>

                  <p className="mt-2 text-xs text-slate-400">
                    {document.document_id}
                  </p>

                  <div className="mt-4 flex flex-wrap gap-2">
                    <span className="rounded-lg bg-slate-100 px-3 py-1 text-xs">
                      Version {document.version}
                    </span>

                    <span className="rounded-lg bg-slate-100 px-3 py-1 text-xs">
                      {document.document_type}
                    </span>

                    <span
                      className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                        document.status?.toLowerCase() === "active"
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {document.status}
                    </span>
                  </div>

                  {reliabilityByDocumentId[document.document_id]
                    ?.requiresReview &&
                    reliabilityByDocumentId[document.document_id]
                      ?.latestActiveVersion === document.version && (
                      <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4">
                        <p className="text-sm font-semibold text-amber-700">
                          ⚠️ Multiple Active Versions
                        </p>

                        <p className="mt-1 text-xs text-amber-600">
                          This document has{" "}
                          {
                            reliabilityByDocumentId[document.document_id]
                              .activeVersions
                          }{" "}
                          active versions. Administrative review is required.
                        </p>

                        <div className="mt-2 text-xs text-amber-700">
                          <span className="font-semibold">
                            Latest active version:
                          </span>{" "}
                          {
                            reliabilityByDocumentId[document.document_id]
                              .latestActiveVersion
                          }
                        </div>
                      </div>
                    )}

                  <div className="mt-4 space-y-1 text-sm text-slate-500">
                    <p>
                      <span className="font-medium">Owner:</span>{" "}
                      {document.owner}
                    </p>

                    <p>
                      <span className="font-medium">Effective:</span>{" "}
                      {document.effective_date}
                    </p>

                    <p>
                      <span className="font-medium">Review:</span>{" "}
                      {document.review_date}
                    </p>
                  </div>

                  <a
                    href={`${window.location.origin}/documents/${document.source_file}`}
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

            {/* No results */}

            {!shown.length && (
              <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
                <FileText className="mx-auto mb-4 h-10 w-10 text-slate-400" />

                <h3 className="text-xl font-semibold">No documents found</h3>

                <p className="mt-2 text-slate-500">
                  Try changing your search or filter.
                </p>
              </div>
            )}
          </>
        )}
      </div>
    </Page>
  );
}
