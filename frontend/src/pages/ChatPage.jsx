import { useState } from "react";
import {
  Send,
  FileText,
  Sparkles,
  Clock3,
  BookOpen,
  ChevronRight,
} from "lucide-react";

import Page from "../components/Page";

const AI_SERVICE_URL = "http://127.0.0.1:8000";

export default function ChatPage() {
  const [q, setQ] = useState("");
  const [messages, setMessages] = useState([]);
  const [busy, setBusy] = useState(false);

  const suggestions = [
    "How many sick leaves do I get?",
    "How do I request a company laptop?",
    "What is the reimbursement policy?",
    "How do I configure the VPN?",
  ];

  async function ask(e) {
    e.preventDefault();

    const question = q.trim();

    if (!question || busy) {
      return;
    }

    setQ("");
    setBusy(true);

    try {
      const response = await fetch(`${AI_SERVICE_URL}/search`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          question,
        }),
      });

      if (!response.ok) {
        throw new Error(`Search request failed: ${response.status}`);
      }

      const hit = await response.json();

      setMessages((previous) => [
        ...previous,
        {
          question,
          ...hit,
        },
      ]);
    } catch (error) {
      console.error("Knowledge search error:", error);

      setMessages((previous) => [
        ...previous,
        {
          question,
          answer:
            "Knowledge search is currently unavailable. Please make sure the FastAPI service is running on port 8000.",
          source: "Search Service",
          confidence: "Unavailable",
          score: 0,
        },
      ]);
    } finally {
      setBusy(false);
    }
  }

  function askSuggestion(suggestion) {
    setQ(suggestion);
  }

  function getRelatedDocuments(related) {
    if (!related) {
      return [];
    }

    if (Array.isArray(related)) {
      return related;
    }

    if (typeof related === "object") {
      return Object.values(related).filter(Boolean);
    }

    return [];
  }

  return (
    <Page
      title="AI Knowledge Assistant"
      intro="Search across enterprise documents, policies, workflows, and internal knowledge."
    >
      <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
        {/* Header */}
        <div className="mb-8 flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-100">
            <Sparkles className="text-teal-700" size={28} />
          </div>

          <div>
            <h2 className="text-2xl font-bold text-slate-900">
              Ask KnowledgeOS
            </h2>

            <p className="text-slate-500">
              Get answers directly from company documents.
            </p>
          </div>
        </div>

        {/* Suggestions */}
        <div className="mb-8 flex flex-wrap gap-3">
          {suggestions.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              onClick={() => askSuggestion(suggestion)}
              className="rounded-full border border-slate-200 px-4 py-2 text-sm font-medium transition duration-300 hover:border-teal-600 hover:text-teal-700"
            >
              {suggestion}
            </button>
          ))}
        </div>

        {/* Conversation */}
        {messages.map((message, index) => {
          const relatedDocuments = getRelatedDocuments(message.related);

          const hasSource = Boolean(message.source);

          return (
            <div key={index} className="mb-8 border-b border-slate-100 pb-8">
              {/* User Question */}
              <div className="mb-6 ml-auto max-w-[75%] rounded-2xl bg-teal-600 px-5 py-4 text-white">
                <div className="mb-2 text-xs font-bold uppercase">You</div>

                <div>{message.question}</div>
              </div>

              {/* AI Answer */}
              <div className="max-w-[90%] rounded-2xl bg-slate-50 p-6">
                {/* AI Header */}
                <div className="mb-5 flex items-center gap-2 text-sm font-bold text-teal-700">
                  <Sparkles size={16} />
                  KnowledgeOS AI
                </div>

                {/* Answer */}
                <p className="whitespace-pre-wrap leading-7 text-slate-700">
                  {message.answer}
                </p>

                {/* Metadata */}
                <div className="mt-5 flex flex-wrap gap-3">
                  {/* Confidence */}
                  {message.confidence && (
                    <span className="rounded-full bg-teal-100 px-3 py-1 text-xs font-semibold text-teal-700">
                      Confidence: {message.confidence}
                    </span>
                  )}

                  {/* Score */}
                  {typeof message.score === "number" && (
                    <span className="rounded-full bg-purple-100 px-3 py-1 text-xs font-semibold text-purple-700">
                      Score: {message.score.toFixed(3)}
                    </span>
                  )}

                  {/* Department */}
                  {message.department && (
                    <span className="rounded-full bg-slate-200 px-3 py-1 text-xs font-semibold text-slate-600">
                      {message.department}
                    </span>
                  )}

                  {/* Document ID */}
                  {message.document_id && (
                    <span className="rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-700">
                      {message.document_id}
                    </span>
                  )}

                  {/* Version */}
                  {message.version && (
                    <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-700">
                      Version {message.version}
                    </span>
                  )}

                  {/* Status */}
                  {message.status && (
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        message.status.toLowerCase() === "active"
                          ? "bg-green-100 text-green-700"
                          : "bg-slate-200 text-slate-600"
                      }`}
                    >
                      {message.status}
                    </span>
                  )}
                </div>

                {/* Dates */}
                {(message.effective_date || message.review_date) && (
                  <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-xs text-slate-500">
                    {message.effective_date && (
                      <span>Effective: {message.effective_date}</span>
                    )}

                    {message.review_date && (
                      <span>Review: {message.review_date}</span>
                    )}
                  </div>
                )}

                {/* Source Document */}
                {hasSource && (
                  <a
                    href={
                      message.file
                        ? `${window.location.origin}/documents/${encodeURIComponent(
                            message.file,
                          )}`
                        : "#"
                    }
                    target={message.file ? "_blank" : undefined}
                    rel={message.file ? "noreferrer" : undefined}
                    className={`group mt-5 flex items-center gap-4 rounded-2xl border border-slate-200 p-4 transition ${
                      message.file
                        ? "cursor-pointer hover:border-teal-300 hover:bg-teal-50/50"
                        : "cursor-default"
                    }`}
                    onClick={(event) => {
                      if (!message.file) {
                        event.preventDefault();
                      }
                    }}
                  >
                    <FileText size={20} className="shrink-0 text-teal-700" />

                    <div className="min-w-0 flex-1">
                      <div className="text-xs text-slate-500">
                        Source document
                      </div>

                      <div className="break-words font-semibold text-slate-900">
                        {message.source}
                      </div>

                      {message.document_id && (
                        <div className="mt-1 text-xs text-slate-500">
                          Document ID: {message.document_id}
                        </div>
                      )}

                      {message.version && (
                        <div className="mt-1 text-xs text-slate-500">
                          Version: {message.version}
                        </div>
                      )}
                    </div>

                    {message.file && (
                      <BookOpen
                        size={18}
                        className="shrink-0 text-slate-400 transition group-hover:text-teal-700"
                      />
                    )}
                  </a>
                )}

                {/* Retrieved Passage */}
                {message.excerpt && (
                  <details className="group mt-5 rounded-2xl border border-slate-200">
                    <summary className="flex cursor-pointer list-none items-center gap-2 p-4 font-semibold text-teal-700">
                      <ChevronRight
                        size={18}
                        className="transition-transform group-open:rotate-90"
                      />
                      Show retrieved document passage
                    </summary>

                    <div className="border-t border-slate-200 p-4">
                      <p className="whitespace-pre-wrap text-sm leading-7 text-slate-600">
                        {message.excerpt}
                      </p>
                    </div>
                  </details>
                )}

                {/* Related Documents */}
                {relatedDocuments.length > 0 && (
                  <details className="group mt-4 rounded-2xl border border-slate-200">
                    <summary className="flex cursor-pointer list-none items-center gap-2 p-4 font-semibold text-slate-700">
                      <ChevronRight
                        size={18}
                        className="transition-transform group-open:rotate-90"
                      />
                      Related documents
                    </summary>

                    <div className="border-t border-slate-200 p-4">
                      <div className="space-y-3">
                        {relatedDocuments.map((document, relatedIndex) => (
                          <div
                            key={relatedIndex}
                            className="flex items-start gap-3 rounded-xl bg-slate-50 p-3"
                          >
                            <FileText
                              size={17}
                              className="mt-0.5 shrink-0 text-teal-700"
                            />

                            <span className="text-sm leading-6 text-slate-600">
                              {typeof document === "string"
                                ? document
                                : JSON.stringify(document)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </details>
                )}
              </div>
            </div>
          );
        })}

        {/* Empty State */}
        {messages.length === 0 && (
          <div className="mb-8 rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-10 text-center">
            <Sparkles size={30} className="mx-auto mb-3 text-teal-600" />

            <p className="font-semibold text-slate-700">
              Ask a question about company knowledge
            </p>

            <p className="mt-1 text-sm text-slate-500">
              Search policies, procedures, IT documentation, HR rules, security
              guidelines, and more.
            </p>
          </div>
        )}

        {/* Question Form */}
        <form
          onSubmit={ask}
          className="sticky bottom-0 flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-lg"
        >
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Ask anything about company policies..."
            className="flex-1 bg-transparent px-4 py-3 outline-none"
            disabled={busy}
          />

          <button
            type="submit"
            disabled={busy || !q.trim()}
            className="rounded-xl bg-teal-600 p-4 text-white transition duration-300 hover:scale-105 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busy ? (
              <Clock3 size={18} className="animate-spin" />
            ) : (
              <Send size={18} />
            )}
          </button>
        </form>
      </div>
    </Page>
  );
}
