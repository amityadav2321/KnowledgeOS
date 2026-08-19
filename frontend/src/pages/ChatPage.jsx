import { useState } from "react";
import {
  Send,
  FileText,
  BookOpen,
  Sparkles,
  Clock3,
} from "lucide-react";

import Page from "../components/Page";

export default function ChatPage() {
  const [q, setQ] = useState("");
  const [messages, setMessages] = useState([]);
  const [busy, setBusy] = useState(false);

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
          source: "Search service",
          confidence: "Unavailable",
        },
      ]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Page
      title="AI Document Assistant"
      intro="Ask in ordinary language. Answers are simplified from the relevant policy and linked to its original PDF."
    >
      <div className="chat-shell">
        <div className="chat-intro">
          <div className="assistant-mark">
            <Sparkles />
          </div>

          <div>
            <b>Evidence-based policy answers</b>

            <p>
              KnowledgeOS searches all 23 documents and gives the practical
              answer first.
            </p>
          </div>
        </div>

        {messages.map((message, index) => (
          <div className="conversation" key={index}>
            <div className="user-message">
              <span>You</span>

              {message.question}
            </div>

            <div className="bot-message">
              <span>
                <Sparkles size={14} /> Simple answer from policy
              </span>

              <p>{message.answer}</p>

              <div className="retrieval-meta">
                <span>{message.confidence} match</span>

                <span>{message.department} knowledge base</span>
              </div>

              {message.file && (
                <a
                  className="source source-button"
                  href={`/documents/${message.file}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  <FileText size={15} />

                  <div>
                    <small>Verify in source document</small>

                    <b>{message.source}</b>
                  </div>

                  <BookOpen size={16} />
                </a>
              )}

              {message.excerpt && (
                <details className="match-detail">
                  <summary>Show exact policy passage</summary>

                  <p>{message.excerpt}</p>
                </details>
              )}
            </div>
          </div>
        ))}

        <form className="ask" onSubmit={ask}>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Ask about leave, reimbursement, VPN, security, or any policy…"
          />

          <button disabled={busy}>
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