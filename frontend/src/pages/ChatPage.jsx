import { useState } from "react";
import { ArrowRight, BookOpen, CheckCircle2, ChevronRight, Clock3, FileText, Search, Send, Sparkles } from "lucide-react";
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
const intentDescriptions = {
  LEAVE_REQUEST: "Start the governed leave workflow with your reporting manager and HR.",
  WFH_REQUEST: "Start the work-from-home workflow for manager and HR review.",
  IT_SERVICE_REQUEST: "Route an IT support request to the appropriate service team.",
  ACCESS_REQUEST: "Request resource access through the applicable manager and IT/security route.",
  REIMBURSEMENT_REQUEST: "Submit an expense reimbursement or refund request for review.",
  PURCHASE_REQUEST: "Start procurement using the applicable approval policy.",
  SECURITY_INCIDENT: "Report the incident to Security Operations for triage and escalation.",
  FACILITIES_REQUEST: "Raise a facilities or safety request with the responsible team.",
};
const suggestions = [
  "How do I request a company laptop?",
  "I want to submit a reimbursement request.",
  "How do I request work from home?",
  "How do I request IT support?",
];

function relatedDocuments(related) {
  if (!related) return [];
  if (Array.isArray(related)) return related;
  return typeof related === "object" ? Object.values(related).filter(Boolean) : [];
}

function Badge({ children, tone = "neutral" }) {
  const styles = {
    neutral: "border-slate-700 bg-slate-900 text-slate-300",
    green: "border-emerald-400/20 bg-emerald-400/10 text-emerald-300",
    blue: "border-cyan-400/20 bg-cyan-400/10 text-cyan-300",
    purple: "border-violet-400/20 bg-violet-400/10 text-violet-300",
  };
  return <span className={`inline-flex items-center rounded-full border px-3 py-1.5 text-xs font-bold ${styles[tone] || styles.neutral}`}>{children}</span>;
}

function Confidence({ value }) {
  const v = String(value || "").toLowerCase();
  const label = v === "high" ? "High grounding" : v === "medium" ? "Medium grounding" : value || "Grounded";
  const tone = v === "high" ? "green" : v === "medium" ? "neutral" : "neutral";
  return <Badge tone={tone}><CheckCircle2 size={13} className="mr-1.5" />{label}</Badge>;
}

function answerProviderLabel(provider) {
  const labels = {
    "extractive-fallback": "Extractive fallback",
    "extractive-structured": "Structured extractive answer",
    OllamaProvider: "Ollama response",
    GeminiProvider: "Gemini response",
    OpenAICompatibleProvider: "External API response",
  };
  return labels[provider] || (provider ? `${provider} response` : null);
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
      const hit = await apiRequest("/knowledge/search", { method: "POST", body: JSON.stringify({ question, top_k: 5 }) });
      setMessages((previous) => [...previous, { question, ...hit }]);
    } catch (error) {
      console.error("Knowledge search error:", error);
      setMessages((previous) => [...previous, { question, answer: "Knowledge search is currently unavailable. Please check the KnowledgeOS AI service.", source: "Search Service", confidence: "Unavailable" }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Page title="AI Knowledge Assistant" intro="Search governed enterprise knowledge and move from understanding to action.">
      <div className="kos-chat-shell overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-[0_20px_60px_rgba(24,65,61,.08)]">
        <header className="kos-chat-hero relative overflow-hidden border-b border-white/[0.06] bg-gradient-to-br from-[#030714] via-[#071225] to-[#073d3c] px-6 py-8 text-white sm:px-9">
          <div className="absolute -right-24 -top-28 h-72 w-72 rounded-full bg-emerald-400/10 blur-3xl" />
          <div className="absolute -bottom-28 left-1/3 h-64 w-64 rounded-full bg-cyan-400/10 blur-3xl" />
          <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-300/20 bg-emerald-400/10 text-emerald-300"><Sparkles size={27} /></div>
              <div><div className="mb-1 text-[10px] font-black uppercase tracking-[.2em] text-emerald-300 sm:text-xs">KnowledgeOS Intelligence</div><h2 className="text-2xl font-black tracking-tight sm:text-3xl">Ask KnowledgeOS</h2><p className="mt-1 text-sm text-slate-400">Grounded answers from your indexed enterprise knowledge.</p></div>
            </div>
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-emerald-300/15 bg-emerald-400/[.07] px-4 py-2 text-xs font-bold text-emerald-200"><span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />Local RAG</div>
          </div>
        </header>

        <div className="kos-chat-content p-5 sm:p-8">
          <div className="mb-7">
            <div className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-200"><Search size={16} className="text-emerald-300" />Try a question</div>
            <div className="flex flex-wrap gap-2.5">{suggestions.map((suggestion) => <button key={suggestion} type="button" onClick={() => setQ(suggestion)} className="rounded-full border border-slate-700 bg-slate-900/60 px-4 py-2.5 text-left text-xs font-semibold text-slate-300 transition hover:-translate-y-0.5 hover:border-emerald-400/30 hover:bg-emerald-400/[.07] hover:text-emerald-200">{suggestion}</button>)}</div>
          </div>

          {messages.length === 0 && <div className="mb-8 rounded-3xl border border-slate-800 bg-[#0a1322] px-6 py-12 text-center"><div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-400/15 bg-emerald-400/10 text-emerald-300"><BookOpen size={25} /></div><p className="font-bold text-slate-100">Your enterprise knowledge, in one place</p><p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-slate-400">Ask about HR policies, IT procedures, security guidelines, reimbursements, procurement, facilities, and other indexed company knowledge.</p></div>}

          {messages.map((message, index) => {
            const documents = relatedDocuments(message.related);
            const actionLabel = intentLabels[message.intent] || "Start Request";
            return <div key={index} className="mb-8 last:mb-4">
              <div className="mb-4 ml-auto max-w-[92%] rounded-2xl rounded-tr-md border border-emerald-300/10 bg-gradient-to-br from-emerald-500 to-teal-500 px-5 py-4 text-slate-950 shadow-[0_15px_40px_-20px_rgba(16,185,129,.55)] sm:max-w-[76%]"><div className="mb-1.5 text-[10px] font-black uppercase tracking-[.18em] text-emerald-950/70">You</div><div className="text-sm font-semibold leading-6 sm:text-base">{message.question}</div></div>
              <div className="max-w-[96%] rounded-3xl border border-slate-800 bg-[#0a1220] p-5 shadow-[0_20px_60px_-35px_rgba(0,0,0,.9)] sm:p-7">
                <div className="mb-5 flex items-center justify-between gap-4"><div className="flex items-center gap-3"><div className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-400/15 bg-emerald-400/10 text-emerald-300"><Sparkles size={17} /></div><div><div className="text-sm font-extrabold text-slate-100">KnowledgeOS AI</div><div className="text-[11px] text-slate-500">Grounded response</div></div></div>{message.confidence && <Confidence value={message.confidence} />}</div>
                <div className="rounded-2xl border border-slate-800 bg-[#07101d] px-5 py-4"><p className="whitespace-pre-line text-sm leading-7 text-slate-300 sm:text-[15px]">{message.answer}</p></div>

                {message.action_required && <div className="mt-5 rounded-2xl border border-emerald-400/15 bg-emerald-400/[.06] p-4 sm:p-5"><div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"><div className="flex items-start gap-3"><div className="mt-0.5 flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-400/15 bg-emerald-400/10 text-emerald-300"><CheckCircle2 size={18} /></div><div><p className="font-extrabold text-emerald-200">Recommended workflow</p><p className="mt-1 max-w-2xl text-xs leading-5 text-slate-400">{intentDescriptions[message.intent] || "KnowledgeOS detected an actionable request and can start the governed workflow."}</p></div></div><Link to={`/requests?text=${encodeURIComponent(message.question)}`} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-400 px-4 py-3 text-sm font-black text-slate-950 transition hover:-translate-y-0.5 hover:bg-emerald-300">{actionLabel}<ArrowRight size={16} /></Link></div></div>}

                <div className="mt-5 flex flex-wrap gap-2">{typeof message.score === "number" && <Badge tone="purple">Relevance {message.score.toFixed(3)}</Badge>}{message.department && <Badge>{message.department}</Badge>}{message.version && <Badge tone="blue">Version {message.version}</Badge>}{message.status && <Badge tone={String(message.status).toLowerCase() === "active" ? "green" : "neutral"}>{message.status}</Badge>}{answerProviderLabel(message.answer_provider) && <Badge tone="green">{answerProviderLabel(message.answer_provider)}</Badge>}{message.retrieval_optimized && <Badge tone="neutral"><Sparkles size={12} className="mr-1" />Query optimized</Badge>}</div>
                {(message.effective_date || message.review_date) && <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-xs font-medium text-slate-500">{message.effective_date && <span>Effective: {message.effective_date}</span>}{message.review_date && <span>Review: {message.review_date}</span>}</div>}

                {message.file && <button type="button" onClick={() => openProtectedPdf(`/knowledge/file/${encodeURIComponent(message.file)}`).catch(console.error)} className="mt-5 flex w-full items-center gap-4 rounded-2xl border border-slate-800 bg-slate-900/50 p-4 text-left transition hover:-translate-y-0.5 hover:border-emerald-400/25 hover:bg-emerald-400/[.04]"><div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-700 bg-slate-950 text-emerald-300"><FileText size={19} /></div><div className="min-w-0 flex-1"><div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Primary source · Open document</div><div className="mt-1 break-words text-sm font-bold text-slate-200">{message.source || message.file}</div>{message.document_id && <div className="mt-1 text-xs text-slate-500">Document ID: {message.document_id}</div>}</div><BookOpen size={18} className="shrink-0 text-emerald-300" /></button>}

                {documents.length > 0 && <details className="group mt-4 overflow-hidden rounded-2xl border border-slate-800 bg-slate-950/30"><summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3.5 text-sm font-bold bg-slate-200 "><ChevronRight size={17} className="transition-transform group-open:rotate-90" />Related documents<span className="ml-auto rounded-full border border-slate-700 bg-slate-900 px-2 py-0.5 text-[10px] text-slate-500">{documents.length}</span></summary><div className="space-y-2 border-t border-slate-800 p-3">{documents.map((document, relatedIndex) => <div key={relatedIndex} className="flex items-start gap-3 rounded-xl bg-slate-900/70 p-3"><FileText size={16} className="mt-0.5 shrink-0 text-emerald-300" /><span className="text-xs leading-5 text-slate-400">{typeof document === "string" ? document : JSON.stringify(document)}</span></div>)}</div></details>}
              </div>
            </div>;
          })}

          <form onSubmit={ask} className="sticky bottom-3 z-10 mt-5 flex items-center gap-2 rounded-2xl border border-slate-700 bg-[#0a1322]/95 p-2 shadow-[0_20px_55px_-25px_rgba(0,0,0,.9)] backdrop-blur-xl"><div className="hidden h-10 w-10 items-center justify-center rounded-xl border border-emerald-400/15 bg-emerald-400/[.07] text-emerald-300 sm:flex"><Search size={18} /></div><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ask about company knowledge..." className="min-w-0 flex-1 bg-transparent px-3 py-3 text-sm font-medium text-slate-100 outline-none placeholder:text-slate-500" disabled={busy} /><button type="submit" disabled={busy || !q.trim()} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-400 text-slate-950 transition hover:-translate-y-0.5 hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-30" aria-label="Search knowledge">{busy ? <Clock3 size={18} className="animate-spin" /> : <Send size={18} />}</button></form>
        </div>
      </div>
    </Page>
  );
}
