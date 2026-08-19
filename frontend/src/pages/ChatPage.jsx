import { useState } from "react";
import {
  Send,
  FileText,
  Sparkles,
  Clock3,
  BookOpen,
} from "lucide-react";

import Page from "../components/Page";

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
      const response = await fetch(
        "http://localhost:8000/search",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            question,
          }),
        }
      );

      if (!response.ok) {
        throw new Error();
      }

      const hit = await response.json();

      setMessages((previous) => [
        ...previous,
        {
          question,
          ...hit,
        },
      ]);
    } catch {
      setMessages((previous) => [
        ...previous,
        {
          question,
          answer:
            "Local search is unavailable. Start the FastAPI service on port 8000.",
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
      intro="Search across enterprise documents, policies, workflows, and internal knowledge."
    >
      <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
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

        <div className="mb-8 flex flex-wrap gap-3">
          {suggestions.map((suggestion) => (
            <button
              key={suggestion}
              onClick={() => setQ(suggestion)}
              className="rounded-full border border-slate-200 px-4 py-2 text-sm font-medium transition duration-300 hover:border-teal-600 hover:text-teal-700"
            >
              {suggestion}
            </button>
          ))}
        </div>

        {messages.map((message, index) => (
          <div
            key={index}
            className="mb-8 border-b border-slate-100 pb-8"
          >
            <div className="mb-6 ml-auto max-w-[75%] rounded-2xl bg-teal-600 px-5 py-4 text-white">
              <div className="mb-2 text-xs font-bold uppercase">
                You
              </div>

              {message.question}
            </div>

            <div className="max-w-[90%] rounded-2xl bg-slate-50 p-6">
              <div className="mb-4 flex items-center gap-2 text-sm font-bold text-teal-700">
                <Sparkles size={16} />

                KnowledgeOS AI
              </div>

              <p className="leading-7 text-slate-700">
                {message.answer}
              </p>

              <div className="mt-5 flex flex-wrap gap-3">
                <span className="rounded-full bg-teal-100 px-3 py-1 text-xs font-semibold text-teal-700">
                  {message.confidence} Match
                </span>

                {message.department && (
                  <span className="rounded-full bg-slate-200 px-3 py-1 text-xs font-semibold text-slate-600">
                    {message.department}
                  </span>
                )}
              </div>

              {message.file && (
                <a
                  href={`/documents/${message.file}`}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-5 flex items-center gap-4 rounded-2xl border border-slate-200 p-4 transition hover:border-teal-600"
                >
                  <FileText
                    size={20}
                    className="text-teal-700"
                  />

                  <div className="flex-1">
                    <div className="text-xs text-slate-500">
                      Source document
                    </div>

                    <div className="font-semibold">
                      {message.source}
                    </div>
                  </div>

                  <BookOpen
                    size={18}
                    className="text-slate-400"
                  />
                </a>
              )}

              {message.excerpt && (
                <details className="mt-5 rounded-2xl border border-slate-200 p-4">
                  <summary className="cursor-pointer font-semibold text-teal-700">
                    Show exact policy passage
                  </summary>

                  <p className="mt-4 text-sm leading-7 text-slate-600">
                    {message.excerpt}
                  </p>
                </details>
              )}
            </div>
          </div>
        ))}

        <form
          onSubmit={ask}
          className="sticky bottom-0 flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-lg"
        >
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Ask anything about company policies..."
            className="flex-1 bg-transparent px-4 py-3 outline-none"
          />

          <button
            disabled={busy}
            className="rounded-xl bg-teal-600 p-4 text-white transition duration-300 hover:scale-105"
          >
            {busy ? (
              <Clock3 size={18} />
            ) : (
              <Send size={18} />
            )}
          </button>
        </form>
      </div>
    </Page>
  );
}