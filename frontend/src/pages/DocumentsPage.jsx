import { useEffect, useMemo, useState } from "react";
import { BookOpen, Database, Download, ExternalLink, FileText, Loader2, RefreshCw, Search, Trash2, Upload, X } from "lucide-react";
import Page from "../components/Page";
import { apiRequest, fetchProtectedPdf, openProtectedPdf } from "../services/auth";

const ADMIN_ROLES = ["Knowledge Administrator", "System Administrator"];
const PAGE_SIZE = 12;
const DEPARTMENT_OPTIONS = [
  { value: "HR", label: "Human Resources" },
  { value: "IT", label: "Information Technology" },
  { value: "INFORMATION_SECURITY", label: "Information Security" },
  { value: "FINANCE_PROCUREMENT", label: "Finance & Procurement" },
  { value: "ADMINISTRATION_FACILITIES", label: "Administration & Facilities" },
];

function departmentLabel(value) {
  return DEPARTMENT_OPTIONS.find((item) => item.value === value)?.label || value || "General";
}

function displayTitle(document) {
  return document?.title || document?.source_file || "Untitled knowledge document";
}

export default function DocumentsPage({ user }) {
  const [documents, setDocuments] = useState([]);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [query, setQuery] = useState("");
  const [dept, setDept] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [opening, setOpening] = useState("");
  const [viewer, setViewer] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [reindexing, setReindexing] = useState(false);
  const [uploadDepartment, setUploadDepartment] = useState("HR");
  const [deleting, setDeleting] = useState("");
  const isAdmin = ADMIN_ROLES.includes(user?.role);

  async function fetchDocuments() {
    try {
      setLoading(true);
      setError("");
      const data = await apiRequest("/knowledge/documents");
      setDocuments(data.documents || []);
    } catch (err) {
      setError(err.message || "Unable to load the knowledge repository.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { fetchDocuments(); }, []);
  useEffect(() => () => { if (viewer?.url) URL.revokeObjectURL(viewer.url); }, [viewer]);

  const departments = useMemo(() => ["All", ...new Set(documents.map((d) => d.department).filter(Boolean))], [documents]);
  const shown = useMemo(() => {
    const term = query.trim().toLowerCase();
    return documents.filter((d) => {
      const haystack = `${displayTitle(d)} ${d.document_id || ""} ${d.document_type || ""} ${d.source_file || ""}`.toLowerCase();
      return (dept === "All" || d.department === dept) && haystack.includes(term);
    });
  }, [documents, dept, query]);
  const visibleDocuments = shown.slice(0, visibleCount);

  useEffect(() => { setVisibleCount(PAGE_SIZE); }, [dept, query]);

  async function readDocument(document) {
    const filename = document.source_file;
    if (!filename) return setError("This knowledge asset does not have a readable PDF source.");
    try {
      setOpening(filename); setError(""); setNotice("");
      const url = await fetchProtectedPdf(`/knowledge/file/${encodeURIComponent(filename)}`);
      setViewer({ url, title: displayTitle(document), filename });
    } catch (err) { setError(err.message || "Unable to open this document."); }
    finally { setOpening(""); }
  }

  async function openExternal(document) {
    const filename = document.source_file;
    if (!filename) return setError("This knowledge asset does not have a readable PDF source.");
    try {
      setOpening(filename); setError("");
      await openProtectedPdf(`/knowledge/file/${encodeURIComponent(filename)}`);
    } catch (err) { setError(err.message || "Unable to open this document in a new tab."); }
    finally { setOpening(""); }
  }

  function closeViewer() {
    if (viewer?.url) URL.revokeObjectURL(viewer.url);
    setViewer(null);
  }

  function downloadViewer() {
    if (!viewer?.url) return;
    const link = document.createElement("a");
    link.href = viewer.url; link.download = viewer.filename || "knowledge-document.pdf";
    document.body.appendChild(link); link.click(); link.remove();
  }

  async function uploadDocument(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) return setError("Only PDF documents are supported.");
    if (file.size > 20 * 1024 * 1024) return setError("PDF must be 20 MB or smaller.");
    if (!uploadDepartment) return setError("Select the department before uploading.");

    try {
      setUploading(true); setError(""); setNotice("");
      const bytes = new Uint8Array(await file.arrayBuffer());
      let binary = "";
      const step = 0x8000;
      for (let i = 0; i < bytes.length; i += step) binary += String.fromCharCode(...bytes.subarray(i, i + step));
      const result = await apiRequest("/knowledge/upload", {
        method: "POST",
        body: JSON.stringify({ filename: file.name, content_base64: btoa(binary), department: uploadDepartment }),
      });
      const uploadedTitle = result.document?.title || file.name;
      setNotice(`${uploadedTitle} added to ${departmentLabel(uploadDepartment)} and indexed.`);
      setDept(uploadDepartment);
      await fetchDocuments();
    } catch (err) { setError(err.message || "Document upload failed."); }
    finally { setUploading(false); }
  }

  async function deleteDocument(document) {
    const filename = document.source_file;
    if (!filename) return setError("This document does not have a valid source file.");
    const label = displayTitle(document);
    const department = document.department || "";
    if (!department) return setError(`Cannot safely delete ${label} because its department is missing.`);
    if (!window.confirm(`Delete "${label}" from ${departmentLabel(department)}?\n\nThe file will be removed from the knowledge repository and the RAG index will be rebuilt.`)) return;

    try {
      setDeleting(filename); setError(""); setNotice("");
      const params = new URLSearchParams({ file_name: filename, department });
      await apiRequest(`/knowledge/document?${params.toString()}`, { method: "DELETE" });
      setNotice(`${label} was deleted from the knowledge repository.`);
      if (viewer?.filename === filename) closeViewer();
      await fetchDocuments();
    } catch (err) { setError(err.message || "Document deletion failed."); }
    finally { setDeleting(""); }
  }

  async function reindex() {
    try {
      setReindexing(true); setError("");
      const result = await apiRequest("/knowledge/reindex", { method: "POST" });
      setNotice(`Knowledge index rebuilt: ${result.index?.documents || 0} documents, ${result.index?.chunks || 0} chunks.`);
    } catch (err) { setError(err.message || "Reindex failed."); }
    finally { setReindexing(false); }
  }

  return (
    <Page title="Knowledge Repository" intro="Governed policies, procedures and enterprise knowledge in one searchable workspace.">
      <div className="space-y-7">
        {isAdmin && (
          <section className="kos-surface rounded-[1.75rem] p-5 sm:p-6">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <div className="kos-eyebrow"><span /> Administration</div>
                <h2 className="mt-2 text-xl font-extrabold">Knowledge controls</h2>
                <p className="mt-1 text-sm text-slate-400">Place each document in the correct department before it enters the governed knowledge base.</p>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                <label className="min-w-[220px]">
                  <span className="mb-1.5 block text-[10px] font-black uppercase tracking-[.14em] text-slate-500">Document department</span>
                  <select value={uploadDepartment} onChange={(e) => setUploadDepartment(e.target.value)} disabled={uploading} className="kos-select w-full">
                    {DEPARTMENT_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                  </select>
                </label>
                <label className={`kos-primary-button cursor-pointer justify-center ${uploading ? "pointer-events-none opacity-60" : ""}`}>
                  <Upload size={16} />{uploading ? "Indexing…" : "Upload PDF"}
                  <input type="file" accept="application/pdf,.pdf" onChange={uploadDocument} className="hidden" />
                </label>
                <button type="button" onClick={reindex} disabled={reindexing || uploading} className="kos-secondary-button">
                  <Database size={16} />{reindexing ? "Rebuilding…" : "Rebuild index"}
                </button>
              </div>
            </div>
          </section>
        )}

        <section className="kos-surface rounded-[1.75rem] p-4 sm:p-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-3 rounded-2xl border border-white/[0.08] bg-[#0d1626] px-4 py-3 lg:w-[360px]">
              <Search size={18} className="text-slate-500" />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search knowledge…" className="w-full bg-transparent text-sm outline-none" />
            </div>
            <div className="flex flex-wrap gap-2">
              {departments.map((d) => (
                <button
  type="button"
  key={d}
  onClick={() => setDept(d)}
  className={`rounded-xl px-3 py-2 text-xs font-extrabold transition-colors ${
    dept === d
      ? "bg-[#35e6bd] text-[#041019] shadow-[0_8px_25px_rgba(53,230,189,.16)]"
      : "border border-white/[0.08] bg-[#0d1626] text-[#91a0b8] hover:border-emerald-700 hover:bg-[#35e6bd]/10 hover:text-emerald-700"
  }`}
>
 
                  {departmentLabel(d)}
                </button>
              ))}
            </div>
          </div>
        </section>

        {notice && <div className="rounded-2xl border border-emerald-400/15 bg-emerald-400/[0.06] px-4 py-3 text-sm font-semibold text-emerald-300">{notice}</div>}
        {error && <div className="rounded-2xl border border-red-400/20 bg-red-500/[0.07] px-4 py-3 text-sm font-semibold text-red-200">{error}<button type="button" onClick={() => { setError(""); fetchDocuments(); }} className="ml-3 underline">Retry</button></div>}

        {loading ? (
          <div className="kos-surface rounded-3xl p-14 text-center"><RefreshCw className="mx-auto mb-4 animate-spin text-emerald-300" /><p className="text-sm font-bold text-slate-300">Loading knowledge…</p></div>
        ) : (
          <>
            <div className="flex items-end justify-between">
              <div><div className="kos-eyebrow"><span /> Repository</div><h2 className="mt-2 text-2xl font-extrabold">{shown.length} knowledge asset{shown.length === 1 ? "" : "s"}</h2></div>
              <span className="hidden text-xs font-semibold text-slate-500 sm:block">{documents.length} indexed assets</span>
            </div>

            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {visibleDocuments.map((d) => (
                <article key={`${d.document_id || d.source_file}-${d.version || "1.0"}-${d.source_file}`} className="kos-surface group rounded-[1.75rem] p-5 transition duration-300 hover:-translate-y-1 hover:border-emerald-400/20 hover:shadow-[0_24px_55px_rgba(0,0,0,.28)]">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-400/10 text-emerald-300"><FileText size={20} /></div>
                    <span className="max-w-[72%] truncate rounded-full border border-white/[0.08] bg-[#0d1626] px-2.5 py-1 text-[10px] font-bold text-[#93a2ba]">{departmentLabel(d.department)}</span>
                  </div>
                  <h3 className="mt-5 line-clamp-2 text-lg font-extrabold text-white">{displayTitle(d)}</h3>
                  <p className="mt-1 text-[11px] text-slate-500">{d.document_id || d.source_file} · v{d.version || "1.0"}</p>
                  <div className="mt-4 flex flex-wrap gap-2 text-[10px] font-bold text-slate-400"><span className="rounded-lg bg-white/[0.045] px-2.5 py-1">{d.document_type || "General"}</span><span className="rounded-lg bg-emerald-400/10 px-2.5 py-1 text-emerald-300">{d.status || "Active"}</span></div>
                  <div className="mt-5 grid grid-cols-2 gap-2 text-[11px] text-slate-500"><div><span className="block text-slate-600">Owner</span>{d.owner || "—"}</div><div><span className="block text-slate-600">Effective</span>{d.effective_date || "—"}</div></div>
                  <div className="mt-5 grid grid-cols-[1fr_auto] gap-2">
                    <button type="button" onClick={() => readDocument(d)} disabled={opening === d.source_file || deleting === d.source_file} className="kos-primary-button w-full justify-center disabled:opacity-60">{opening === d.source_file ? <Loader2 size={16} className="animate-spin" /> : <BookOpen size={16} />}{opening === d.source_file ? "Opening…" : "Read document"}</button>
                    <button type="button" onClick={() => openExternal(d)} disabled={opening === d.source_file || deleting === d.source_file} className="kos-icon-button h-auto min-h-[42px] w-12" aria-label="Open document in a new tab" title="Open in new tab"><ExternalLink size={16} /></button>
                  </div>
                  {isAdmin && <button type="button" onClick={() => deleteDocument(d)} disabled={deleting === d.source_file || opening === d.source_file} className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl border border-red-400/10 bg-red-500/[0.04] px-3 py-2.5 text-xs font-extrabold text-red-300 transition hover:border-red-400/25 hover:bg-red-500/[0.08] disabled:opacity-60">{deleting === d.source_file ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}{deleting === d.source_file ? "Deleting…" : "Delete document"}</button>}
                </article>
              ))}
            </div>
            {visibleCount < shown.length && <div className="flex justify-center"><button type="button" onClick={() => setVisibleCount((count) => Math.min(count + PAGE_SIZE, shown.length))} className="kos-secondary-button">Load More</button></div>}
            {!shown.length && <div className="kos-surface rounded-3xl p-12 text-center"><FileText className="mx-auto mb-3 text-slate-500" /><h3 className="font-extrabold">No matching knowledge</h3><p className="mt-1 text-sm text-slate-500">Try another search or department.</p></div>}
          </>
        )}
      </div>

      {viewer && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#02050c]/90 p-2 backdrop-blur-md sm:p-5" role="dialog" aria-modal="true" aria-label="Document viewer">
          <div className="flex h-[96vh] w-full max-w-6xl flex-col overflow-hidden rounded-[1.5rem] border border-white/10 bg-[#08101c] shadow-[0_30px_100px_rgba(0,0,0,.55)]">
            <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] px-4 py-3 sm:px-5"><div className="min-w-0"><div className="text-[10px] font-black uppercase tracking-[.18em] text-emerald-300">KnowledgeOS · PDF viewer</div><h2 className="truncate text-sm font-extrabold text-white sm:text-base">{viewer.title}</h2></div><div className="flex shrink-0 items-center gap-2"><button type="button" onClick={downloadViewer} className="kos-icon-button" aria-label="Download document" title="Download"><Download size={16} /></button><button type="button" onClick={closeViewer} className="kos-icon-button" aria-label="Close document" title="Close"><X size={17} /></button></div></div>
            <div className="min-h-0 flex-1 bg-[#101a2a] p-1 sm:p-2"><object data={viewer.url} type="application/pdf" className="h-full w-full rounded-xl bg-white"><iframe src={viewer.url} title={viewer.title} className="h-full w-full border-0 bg-white" /></object></div>
          </div>
        </div>
      )}
    </Page>
  );
}
