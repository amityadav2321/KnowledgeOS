import {
  FileText,
  Search,
  Workflow,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";

import Page from "../components/Page";
import { documents } from "../data/documents";

export default function HomePage({ user }) {
  return (
    <Page
      title="KnowledgeOS"
      intro={`Welcome, ${user.name}. AI-assisted enterprise knowledge intelligence and workflow automation.`}
    >
      <section className="hero">
        <div className="eyebrow">
          Enterprise intelligence, simplified
        </div>

        <h1>
          Knowledge that is
          <br />
          <em>ready when work happens.</em>
        </h1>

        <p>
          Search 23 enterprise documents, get evidence-linked
          policy answers, and submit everyday employee requests.
        </p>

        <div className="actions">
          <a className="button" href="/chat">
            Search knowledge
            <ArrowRight size={16} />
          </a>

          <a className="button secondary" href="/documents">
            Browse documents
          </a>
        </div>
      </section>

      <div className="stats">
        <div className="stat">
          <FileText />

          <div>
            <b>{documents.length}</b>
            <small>Enterprise documents</small>
          </div>
        </div>

        <div className="stat">
          <ShieldCheck />

          <div>
            <b>{user.role}</b>
            <small>Your access role</small>
          </div>
        </div>

        <div className="stat">
          <Search />

          <div>
            <b>Local</b>
            <small>Document retrieval</small>
          </div>
        </div>

        <div className="stat">
          <Workflow />

          <div>
            <b>2</b>
            <small>Workflow types</small>
          </div>
        </div>
      </div>
    </Page>
  );
}