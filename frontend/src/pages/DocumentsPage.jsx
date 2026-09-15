import { useEffect, useMemo, useState } from "react";
import { BookOpen, Database, ExternalLink, FileText, FolderOpen, Loader2, RefreshCw, Search, Upload, X } from "lucide-react";
import Page from "../components/Page";
import { apiRequest, fetchProtectedPdf } from "../services/auth";

const ADMIN_ROLES = ["Knowledge Administrator", "System Administrator"];

export default function DocumentsPage({ user }) {
  const [documents, setDocuments] = useState([]);
  const [query, setQuery] = useState("");
  const [dept, setDept] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [reindexing, setReindexing] = useState(false);
  const [uploadMessage, setUploadMessage] = useState("");
  const [viewer, setViewer] = useState(null);
  const [opening, setOpening] = useState("");

  const isAdmin = ADMIN_ROLES.includes(user?.role);

  const fetchDocuments = async () => {
    try {
      setLoading(true);
      setError("");
      const data = await apiRequest("/knowledge/documents");
      setDocuments(data.documents || []);
    } catch (err) {
      setError("Unable to connect to the Knowledge Repository.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchDocuments(); }, []);

  useEffect(() => () => {
    if (viewer?.url) URL.revokeObjectURL(viewer.url);
  }, [viewer]);

  const departments = useMemo(
    () => ["All", ...new Set(documents.map((d) => d.department).filter(Boolean))],
    [documents]
  );

  const reliabilityByDocumentId = useMemo(() => {
    const groups = {};
    documents.forEach((document) => { (groups[document.document_id] ||= []).push(document); });
    return Object.fromEntries(Object.entries(groups).map(([id, versions]) => {
      const active = versions.filter((d) => d.status?.toLowerCase() === "active");
      const latest = [...active].sort((a, b) => (parseFloat(b.version) || 0) - (parseFloat(a.version) || 0))[0];
      return [id, { multipleActive: active.length > 1, latestActiveVersion: latest?.version || null }];
    }));
  }, [documents]);

  const shown = useMemo(() => documents.filter((document) => {
    const text = `${document.title || ""} ${document.document_id || ""} ${document.document_type || ""}`.toLowerCase();
    return (dept === "All" || document.department === dept) && text.includes(query.toLowerCase());
  }), [documents, query, dept]);

  async function readDocument(document) {
    const filename = document.source_file;
    if (!filename) {
      setError("This knowledge asset does not have a readable PDF source.");
      return;
    }
    try {
      setOpening(filename);
      setError("");
      const url = await fetchProtectedPdf(`/knowledge/file/${encodeURIComponent(filename)}`);
      setViewer({ url, title: document.title || filename, filename });
    } catch (err) {
      setError(err.message || "Unable to open document.");
    } finally {
      setOpening("");
    }
  }

  function closeViewer() {
    if (viewer?.url) URL.revokeObjectURL(viewer.url);
    setViewer(null);
  }

  function openViewerInNewTab() {
    if (!viewer?.url) return;
    const popup = window.open(viewer.url, "_blank", "noopener,noreferrer");
    if (!popup) setError("Your browser blocked the new tab. The document is still available in the in-app viewer.");
  }

  async function uploadDocument(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      setError("Only PDF documents are supported.");
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      setError("PDF must be 20 MB or smaller.");
      return;
    }
    try {
      setUploading(true);
      setError("");
      setUploadMessage("");
      const buffer = await file.arrayBuffer();
      let binary = "";
      const bytes = new Uint8Array(buffer);
      const step = 0x8000;
      for (let i = 0; i < bytes.length; i += step) binary += String.fromCharCode(...bytes.subarray(i, i + step));
      const content_base64 = btoa(binary);
      const result = await apiRequest("/knowledge/upload", {
        method: "POST",
        body: JSON.stringify({ filename: file.name, content_base64 }),
      });
      setUploadMessage(`${result.document?.title || file.name} uploaded and indexed (${result.chunk_count || 0} chunks).`);
      await fetchDocuments();
    } catch (err) {
      setError(err.message || "Document upload failed.");
    } finally {
      setUploading(false);
    }
  }

  async function reindex() {
    try {
      setReindexing(true);
      setError("");
      setUploadMessage("");
      const result = await apiRequest("/knowledge/reindex", { method: "POST" });
      setUploadMessage(`Knowledge index rebuilt: ${result.index?.documents || 0} documents, ${result.index?.chunks || 0} chunks.`);
    } catch (err) {
      setError(err.message || "Reindex failed.");
    } finally {
      setReindexing(false);
    }
  }

  return (
    <Page title="Knowledge Repository" intro="Explore enterprise policies, procedures, guidelines, and governed knowledge assets.">
      <div className="space-y-8">
        {isAdmin && (
          <section className="rounded-3xl border border-emerald-200 bg-white p-7 shadow-sm">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700"><Upload size={22} /></div>
                <div><h2 className="text-2xl font-bold">Knowledge Administration</h2><p className="text-sm text-slate-500">Upload a new PDF or rebuild the RAG index.</p></div>
              </div>
              <div className="flex flex-wrap gap-3">
                <label className={`inline-flex cursor-pointer items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-700 ${uploading ? "pointer-events-none opacity-60" : ""}`}>
                  <Upload size={17} />{uploading ? "Uploading & Indexing..." : "Upload PDF"}
                  <input type="file" accept="application/pdf,.pdf" onChange={uploadDocument} className="hidden" />
                </label>
                <button onClick={reindex} disabled={reindexing} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold hover:border-emerald-600 disabled:opacity-60">
                  <Database size={17} />{reindexing ? "Rebuilding..." : "Rebuild Index"}
                </button>
              </div>
            </div>
            {uploadMessage && <div className="mt-5 rounded-xl bg-emerald-50 p-4 text-sm font-medium text-emerald-700">{uploadMessage}</div>}
            <p className="mt-4 text-xs text-slate-400">PDF only · maximum 20 MB · the document is ingested, chunked, embedded, and added to retrieval automatically.</p>
          </section>
        )}

        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-5 py-4 lg:w-96">
              <Search className="h-5 w-5 text-slate-400" /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search documents..." className="w-full bg-transparent outline-none" />
            </div>
            <div className="flex flex-wrap gap-3">{departments.map((department) => <button key={department} onClick={() => setDept(department)} className={`rounded-full px-4 py-2 text-sm font-semibold ${dept === department ? "bg-emerald-600 text-white shadow-lg" : "border border-slate-200 bg-white hover:border-emerald-600 hover:text-emerald-600"}`}>{department}</button>)}</div>
          </div>
        </div>

        {loading ? (
          <div className="rounded-3xl border border-slate-200 bg-white p-12 text-center"><RefreshCw className="mx-auto mb-4 h-10 w-10 animate-spin text-emerald-600" /><h3 className="text-xl font-semibold">Loading Knowledge Repository...</h3></div>
        ) : error ? (
          <div className="rounded-3xl border border-red-200 bg-red-50 p-8 text-center"><FileText className="mx-auto mb-4 h-10 w-10 text-red-500" /><h3 className="text-xl font-semibold text-red-700">Knowledge Repository Unavailable</h3><p className="mt-2 text-red-600">{error}</p><button onClick={() => { setError(""); fetchDocuments(); }} className="mt-5 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white">Try Again</button></div>
        ) : (
          <>
            <div className="flex items-center justify-between"><div><h2 className="text-2xl font-bold">Documents</h2><p className="text-slate-500">{shown.length} document{shown.length !== 1 && "s"} found</p></div><div className="hidden rounded-2xl border border-slate-200 bg-white px-5 py-3 shadow-sm md:flex md:items-center md:gap-3"><FolderOpen className="text-emerald-600" /><span className="font-medium">{documents.length} Enterprise Documents</span></div></div>
            <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              {shown.map((document) => (
                <article key={`${document.document_id}-${document.version}-${document.source_file}`} className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition-all hover:-translate-y-1 hover:shadow-xl">
                  <div className="flex items-start justify-between"><div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100"><FileText className="h-7 w-7 text-emerald-600" /></div><span className="max-w-[65%] rounded-full bg-slate-100 px-3 py-1 text-center text-xs font-semibold text-slate-600">{document.department}</span></div>
                  <h3 className="mt-6 text-xl font-bold">{document.title}</h3><p className="mt-2 text-xs text-slate-400">{document.document_id}</p>
                  <div className="mt-4 flex flex-wrap gap-2"><span className="rounded-lg bg-slate-100 px-3 py-1 text-xs">Version {document.version}</span><span className="rounded-lg bg-slate-100 px-3 py-1 text-xs">{document.document_type}</span><span className={`rounded-lg px-3 py-1 text-xs font-semibold ${document.status?.toLowerCase() === "active" ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>{document.status}</span></div>
                  {reliabilityByDocumentId[document.document_id]?.multipleActive && reliabilityByDocumentId[document.document_id]?.latestActiveVersion === document.version && <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm font-semibold text-amber-700">⚠ Multiple Active Versions — Review required</div>}
                  <div className="mt-4 space-y-1 text-sm text-slate-500"><p><span className="font-medium">Owner:</span> {document.owner}</p><p><span className="font-medium">Effective:</span> {document.effective_date}</p><p><span className="font-medium">Review:</span> {document.review_date}</p></div>
                  <button type="button" onClick={() => readDocument(document)} disabled={opening === document.source_file} className="mt-6 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white disabled:cursor-wait disabled:opacity-70">
                    {opening === document.source_file ? <Loader2 size={16} className="animate-spin" /> : <BookOpen size={16} />}
                    {opening === document.source_file ? "Opening..." : "Read Document"}
                  </button>
                </article>
              ))}
            </div>
            {!shown.length && <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center"><FileText className="mx-auto mb-4 h-10 w-10 text-slate-400" /><h3 className="text-xl font-semibold">No documents found</h3><p className="mt-2 text-slate-500">Try changing your search or filter.</p></div>}
          </>
        )}
      </div>

      {viewer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-sm sm:p-6" role="dialog" aria-modal="true" aria-label={`${viewer.title} document viewer`}>
          <div className="flex h-[94vh] w-full max-w-7xl flex-col overflow-hidden rounded-3xl border border-white/10 bg-slate-900 shadow-2xl">
            <div className="flex items-center justify-between gap-4 border-b border-white/10 px-4 py-3 text-white sm:px-6">
              <div className="min-w-0"><div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-emerald-300"><FileText size={14} /> KnowledgeOS Document</div><h2 className="mt-1 truncate font-bold sm:text-lg">{viewer.title}</h2></div>
              <div className="flex shrink-0 items-center gap-2">
                <button type="button" onClick={openViewerInNewTab} className="hidden items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-sm font-semibold hover:bg-white/10 sm:inline-flex"><ExternalLink size={16} /> New tab</button>
                <button type="button" onClick={closeViewer} className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 hover:bg-white/10" aria-label="Close document viewer"><X size={19} /></button>
              </div>
            </div>
            <div className="min-h-0 flex-1 bg-slate-700">
              <iframe src={viewer.url} title={viewer.title} className="h-full w-full border-0 bg-white" />
            </div>
          </div>
        </div>
      )}
    </Page>
  );
}
