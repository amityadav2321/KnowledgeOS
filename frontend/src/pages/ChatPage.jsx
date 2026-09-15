import { useState } from "react";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Clock3,
  FileText,
  Search,
  Send,
  Sparkles,
} from "lucide-react";
import { Link } from "react-router-dom";
import Page from "../components/Page";
import { apiRequest, openProtectedPdf } from "../services/auth";

const intentLabels = {
  LEAVE_REQUEST: "Apply for Leave",
  WFH_REQUEST: "Request Work From Home",
  IT_SERVICE_REQUEST: "Start IT Service Request",
  ACCESS_REQUEST: "Request Access",
  REIMBURSEMENT_REQUEST: "Start Reimbursement",
  PURCHASE_REQUEST: "Start Purchase Request",
  SECURITY_INCIDENT: "Report Security Incident",
  FACILITIES_REQUEST: "Raise Facilities Request",
};

const suggestions = [
  "How many sick leaves do I get?",
  "How do I request a company laptop?",
  "What is the reimbursement policy?",
  "How do I configure the VPN?",
];

function relatedDocuments(related) {
  if (!related) return [];
  if (Array.isArray(related)) return related;
  if (typeof related === "object") return Object.values(related).filter(Boolean);
  return [];
}

function ConfidenceBadge({ value }) {
  const high = String(value || "").toLowerCase() === "high";
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ${high ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200" : "bg-amber-50 text-amber-700 ring-1 ring-amber-200"}`}>
      <CheckCircle2 size={13} />
      {value}
    </span>
  );
}

export default function ChatPage() {
  const [q, setQ] = useState("");
  const [messages, setMessages] = useState([]);
  const [busy, setBusy] = useState(false);

  async function ask(e) {
    e.preventDefault();
    const question = q.trim();
    if (!question || busy) return;

    setQ("");
    setBusy(true);

    try {
      const hit = await apiRequest("/knowledge/search", {
        method: "POST",
        body: JSON.stringify({ question, top_k: 5 }),
      });
      setMessages((previous) => [...previous, { question, ...hit }]);
    } catch (error) {
      console.error("Knowledge search error:", error);
      setMessages((previous) => [
        ...previous,
        {
          question,
          answer: "Knowledge search is currently unavailable. Please make sure the FastAPI service is running on port 8000.",
          source: "Search Service",
          confidence: "Unavailable",
        },
      ]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Page
      title="AI Knowledge Assistant"
      intro="Search enterprise knowledge, get grounded answers, and move directly into governed workflows."
    >
      <div className="overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-[0_24px_70px_-35px_rgba(15,23,42,0.35)]">
        <div className="relative overflow-hidden border-b border-slate-100 bg-gradient-to-br from-slate-950 via-slate-900 to-teal-950 px-6 py-8 text-white sm:px-9">
          <div className="absolute -right-16 -top-20 h-56 w-56 rounded-full bg-teal-400/15 blur-3xl" />
          <div className="absolute -bottom-24 left-1/3 h-48 w-48 rounded-full bg-cyan-300/10 blur-3xl" />

          <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-white/10 shadow-inner backdrop-blur">
                <Sparkles size={27} className="text-teal-200" />
              </div>
              <div>
                <div className="mb-1 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-teal-200">
                  KnowledgeOS Intelligence
                </div>
                <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Ask KnowledgeOS</h2>
                <p className="mt-1 text-sm text-slate-300">Answers grounded in your indexed enterprise documents.</p>
              </div>
            </div>

            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-white/10 bg-white/10 px-4 py-2 text-xs font-semibold text-slate-200 backdrop-blur">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
              Local RAG + Ollama
            </div>
          </div>
        </div>

        <div className="p-5 sm:p-8">
          <div className="mb-7">
            <div className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-800">
              <Search size={16} className="text-teal-600" />
              Try a question
            </div>
            <div className="flex flex-wrap gap-2.5">
              {suggestions.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => setQ(suggestion)}
                  className="rounded-full border border-slate-200 bg-slate-50 px-4 py-2.5 text-left text-xs font-semibold text-slate-600 transition hover:-translate-y-0.5 hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>

          {messages.length === 0 && (
            <div className="mb-8 rounded-3xl border border-dashed border-slate-200 bg-slate-50/80 px-6 py-12 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-100 text-teal-700">
                <BookOpen size={25} />
              </div>
              <p className="font-bold text-slate-800">Your enterprise knowledge, in one place</p>
              <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-slate-500">
                Ask about HR policies, IT procedures, security guidelines, reimbursements, procurement, facilities, and other indexed company knowledge.
              </p>
            </div>
          )}

          {messages.map((message, index) => {
            const documents = relatedDocuments(message.related);
            const actionLabel = intentLabels[message.intent] || "Start Request";

            return (
              <div key={index} className="mb-8 last:mb-4">
                <div className="mb-4 ml-auto max-w-[92%] rounded-2xl rounded-tr-md bg-teal-700 px-5 py-4 text-white shadow-sm sm:max-w-[76%]">
                  <div className="mb-1.5 text-[10px] font-extrabold uppercase tracking-[0.18em] text-teal-100">You</div>
                  <div className="text-sm font-medium leading-6 sm:text-base">{message.question}</div>
                </div>

                <div className="max-w-[96%] rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
                  <div className="mb-5 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                        <Sparkles size={17} />
                      </div>
                      <div>
                        <div className="text-sm font-extrabold text-slate-900">KnowledgeOS AI</div>
                        <div className="text-[11px] font-medium text-slate-400">Grounded response</div>
                      </div>
                    </div>
                    {message.confidence && <ConfidenceBadge value={message.confidence} />}
                  </div>

                  <div className="rounded-2xl bg-slate-50 px-5 py-4 ring-1 ring-slate-100">
                    <p className="whitespace-pre-line text-sm leading-7 text-slate-700 sm:text-[15px]">{message.answer}</p>
                  </div>

                  {message.action_required && (
                    <div className="mt-5 rounded-2xl border border-emerald-200 bg-gradient-to-r from-emerald-50 to-teal-50 p-4 sm:p-5">
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-start gap-3">
                          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                            <CheckCircle2 size={18} />
                          </div>
                          <div>
                            <p className="font-extrabold text-emerald-900">Recommended workflow</p>
                            <p className="mt-1 text-xs leading-5 text-emerald-700">KnowledgeOS detected an actionable request and can start the governed workflow.</p>
                          </div>
                        </div>
                        <Link
                          to={`/requests?text=${encodeURIComponent(message.question)}`}
                          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-emerald-700"
                        >
                          {actionLabel}
                          <ArrowRight size={16} />
                        </Link>
                      </div>
                    </div>
                  )}

                  <div className="mt-5 flex flex-wrap gap-2">
                    {typeof message.score === "number" && (
                      <span className="rounded-full bg-violet-50 px-3 py-1.5 text-xs font-bold text-violet-700 ring-1 ring-violet-100">
                        Relevance {message.score.toFixed(3)}
                      </span>
                    )}
                    {message.department && (
                      <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-600">{message.department}</span>
                    )}
                    {message.version && (
                      <span className="rounded-full bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700">Version {message.version}</span>
                    )}
                    {message.status && (
                      <span className={`rounded-full px-3 py-1.5 text-xs font-bold ${String(message.status).toLowerCase() === "active" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>
                        {message.status}
                      </span>
                    )}
                    {message.retrieval_optimized && (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1.5 text-xs font-bold text-teal-700 ring-1 ring-teal-100">
                        <Sparkles size={12} /> Ollama-enhanced search
                      </span>
                    )}
                  </div>

                  {(message.effective_date || message.review_date) && (
                    <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-xs font-medium text-slate-400">
                      {message.effective_date && <span>Effective: {message.effective_date}</span>}
                      {message.review_date && <span>Review: {message.review_date}</span>}
                    </div>
                  )}

                  {message.file && (
                    <button
                      type="button"
                      onClick={() => openProtectedPdf(`/knowledge/file/${encodeURIComponent(message.file)}`).catch(console.error)}
                      className="mt-5 flex w-full items-center gap-4 rounded-2xl border border-slate-200 bg-slate-50/60 p-4 text-left transition hover:border-teal-300 hover:bg-teal-50/40"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-teal-700 shadow-sm ring-1 ring-slate-200">
                        <FileText size={19} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Primary source</div>
                        <div className="mt-1 break-words text-sm font-bold text-slate-800">{message.source || message.file}</div>
                        {message.document_id && <div className="mt-1 text-xs text-slate-400">Document ID: {message.document_id}</div>}
                      </div>
                      <BookOpen size={18} className="shrink-0 text-slate-400" />
                    </button>
                  )}

                  {documents.length > 0 && (
                    <details className="group mt-4 overflow-hidden rounded-2xl border border-slate-200">
                      <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3.5 text-sm font-bold text-slate-700">
                        <ChevronRight size={17} className="transition-transform group-open:rotate-90" />
                        Related documents
                        <span className="ml-auto rounded-full bg-slate-100 px-2 py-0.5 text-[10px] text-slate-500">{documents.length}</span>
                      </summary>
                      <div className="space-y-2 border-t border-slate-200 p-3">
                        {documents.map((document, relatedIndex) => (
                          <div key={relatedIndex} className="flex items-start gap-3 rounded-xl bg-slate-50 p-3">
                            <FileText size={16} className="mt-0.5 shrink-0 text-teal-700" />
                            <span className="text-xs leading-5 text-slate-600">{typeof document === "string" ? document : JSON.stringify(document)}</span>
                          </div>
                        ))}
                      </div>
                    </details>
                  )}
                </div>
              </div>
            );
          })}

          <form onSubmit={ask} className="sticky bottom-3 z-10 mt-5 flex items-center gap-2 rounded-2xl border border-slate-200 bg-white/95 p-2 shadow-[0_18px_45px_-20px_rgba(15,23,42,0.4)] backdrop-blur">
            <div className="hidden h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700 sm:flex">
              <Search size={18} />
            </div>
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Ask anything about company knowledge..."
              className="min-w-0 flex-1 bg-transparent px-3 py-3 text-sm font-medium text-slate-800 outline-none placeholder:text-slate-400"
              disabled={busy}
            />
            <button
              type="submit"
              disabled={busy || !q.trim()}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-700 text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Search knowledge"
            >
              {busy ? <Clock3 size={18} className="animate-spin" /> : <Send size={18} />}
            </button>
          </form>
        </div>
      </div>
    </Page>
  );
}
