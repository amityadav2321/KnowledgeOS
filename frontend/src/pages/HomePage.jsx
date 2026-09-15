import {
  ArrowRight,
  Bot,
  BrainCircuit,
  CheckCircle2,
  FileSearch,
  GitBranch,
  LockKeyhole,
  MessageSquareText,
  Search,
  ShieldCheck,
  Sparkles,
  Workflow,
} from "lucide-react";
import { Link } from "react-router-dom";
import Page from "../components/Page";

const workflowCards = [
  [
    "01",
    "Leave & HR",
    "Understand leave policy, then route the request through the right approval path.",
  ],
  [
    "02",
    "IT & Access",
    "Separate standard service requests from sensitive access and security operations.",
  ],
  [
    "03",
    "Finance & Procurement",
    "Ground reimbursements and purchases in enterprise policy before routing.",
  ],
  [
    "04",
    "Security & Facilities",
    "Prioritize incidents and workplace issues with department-aware processing.",
  ],
];

const principles = [
  [
    ShieldCheck,
    "Grounded knowledge",
    "Answers stay tied to governed enterprise documents.",
  ],
  [
    BrainCircuit,
    "Intent understanding",
    "Natural language becomes structured intent, entities and priority signals.",
  ],
  [
    GitBranch,
    "Deterministic routing",
    "The policy engine decides the route; AI never invents workflow steps.",
  ],
  [
    LockKeyhole,
    "Auditable execution",
    "Decisions, notes, stages and outcomes remain traceable.",
  ],
];

export default function HomePage({ user }) {
  return (
    <Page
      title="KnowledgeOS"
      intro="Enterprise knowledge intelligence connected to policy-controlled workflows."
    >
      <div className="space-y-8 pb-8 sm:space-y-10">

        {/* HERO */}
        <section className="kos-home-hero relative overflow-hidden rounded-[2rem] border border-emerald-900/10 px-6 py-8 shadow-[0_28px_80px_rgba(24,65,61,.12)] sm:px-10 sm:py-12 lg:px-14 lg:py-14">
          <div className="absolute -right-24 -top-28 h-80 w-80 rounded-full bg-emerald-300/25 blur-3xl" />
          <div className="absolute -bottom-32 left-1/4 h-72 w-72 rounded-full bg-cyan-300/15 blur-3xl" />

          <div className="relative grid gap-10 lg:grid-cols-[1.12fr_.88fr] lg:items-center lg:gap-14">

            <div className="kos-reveal">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-700/10 bg-white/75 px-4 py-2 text-[10px] font-black uppercase tracking-[.18em] text-emerald-700 shadow-sm">
                <Sparkles size={14} />
                Enterprise Knowledge Intelligence
              </div>

              <h2 className="mt-6 max-w-3xl text-4xl font-black leading-[1.03] tracking-[-.05em] text-slate-950 sm:text-5xl lg:text-[4.2rem]">
                Turn organizational knowledge into{" "}
                <span className="text-emerald-600">action.</span>
              </h2>

              <p className="mt-5 max-w-2xl text-base leading-7 text-slate-600 sm:text-lg sm:leading-8">
                KnowledgeOS brings governed documents, grounded AI understanding
                and deterministic workflow automation into one operational layer.
              </p>

              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  to="/chat"
                  className="kos-primary-button rounded-2xl px-5 py-3.5 sm:px-6"
                >
                  Ask KnowledgeOS
                  <ArrowRight size={17} />
                </Link>

                <Link
                  to="/requests"
                  className="kos-secondary-button rounded-2xl px-5 py-3.5 sm:px-6"
                >
                  <Workflow size={17} />
                  Start a workflow
                </Link>
              </div>

              <div className="mt-7 flex flex-wrap gap-x-5 gap-y-3 text-xs font-bold text-slate-500">
                <span className="inline-flex items-center gap-2">
                  <CheckCircle2 size={14} className="text-emerald-600" />
                  Local RAG + governed sources
                </span>

                <span className="inline-flex items-center gap-2">
                  <CheckCircle2 size={14} className="text-emerald-600" />
                  Policy-controlled routing
                </span>

                <span className="inline-flex items-center gap-2">
                  <CheckCircle2 size={14} className="text-emerald-600" />
                  Full request traceability
                </span>
              </div>
            </div>

            {/* INTELLIGENCE CARD */}
            <div className="kos-reveal">
              <div className="rounded-[1.75rem] border border-slate-200 bg-white/90 p-4 shadow-[0_22px_55px_rgba(24,65,61,.10)] backdrop-blur-xl sm:p-5">

                <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                      <Bot size={19} />
                    </div>

                    <div>
                      <div className="text-sm font-black text-slate-900">
                        KnowledgeOS Intelligence
                      </div>

                      <div className="text-[11px] text-slate-500">
                        Understand → Ground → Route
                      </div>
                    </div>
                  </div>

                  <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-black text-emerald-700">
                    ONLINE
                  </span>
                </div>

                <div className="mt-5 rounded-2xl bg-slate-900 p-4 text-white shadow-lg">
                  <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                    Natural language request
                  </div>

                  <p className="mt-2 text-sm leading-6 text-slate-100">
                    “I need approval for a company purchase.”
                  </p>
                </div>

                <div className="my-4 flex justify-center text-emerald-500">
                  <ArrowRight className="rotate-90" size={18} />
                </div>

                <div className="grid gap-2 sm:grid-cols-3">
                  <MiniStep label="Intent" value="Purchase" />
                  <MiniStep label="Grounding" value="Policy" />
                  <MiniStep label="Route" value="Approval" />
                </div>

                <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
                  <div className="flex items-center gap-2 text-xs font-black text-emerald-800">
                    <ShieldCheck size={14} />
                    Deterministic workflow decision
                  </div>

                  <p className="mt-2 text-xs leading-5 text-emerald-700/80">
                    The rules engine applies enterprise policy and records why
                    the route was selected.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* METRICS */}
        <section className="grid gap-4 md:grid-cols-3">
          <Metric
            icon={FileSearch}
            value="Governed"
            label="Enterprise knowledge"
          />

          <Metric
            icon={BrainCircuit}
            value="AI-assisted"
            label="Request understanding"
          />

          <Metric
            icon={Workflow}
            value="Policy-driven"
            label="Workflow execution"
          />
        </section>

        {/* OPERATIONAL COVERAGE */}
        <section>
          <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <div className="text-xs font-black uppercase tracking-[.18em] text-emerald-700">
                Operational coverage
              </div>

              <h2 className="mt-2 text-2xl font-black tracking-tight text-slate-950 sm:text-3xl">
                One platform. Every department.
              </h2>
            </div>

            <p className="max-w-xl text-sm leading-6 text-slate-500">
              Every workspace is role-aware, showing only what each
              responsibility requires.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {workflowCards.map(([number, title, text]) => (
              <div
                key={title}
                className="group rounded-3xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:border-emerald-200 hover:shadow-xl"
              >
                <div
                  className="kos-number-badge"
                  aria-label={`Workflow ${number}`}
                >
                  {number}
                </div>

                <h3 className="mt-5 text-base font-black text-slate-900">
                  {title}
                </h3>

                <p className="mt-2 text-sm leading-6 text-slate-500">
                  {text}
                </p>

                <div className="mt-5 h-1 w-8 rounded-full bg-emerald-500 transition-all group-hover:w-16" />
              </div>
            ))}
          </div>
        </section>

        {/* TRUST */}
        <section className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm sm:p-9">
          <div className="mb-6">
            <div className="text-xs font-black uppercase tracking-[.18em] text-emerald-700">
              Built for trust
            </div>

            <h2 className="mt-2 text-2xl font-black tracking-tight sm:text-3xl">
              Intelligence with boundaries.
            </h2>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
              Language understanding is separated from business-rule execution
              so automation remains explainable and controllable.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {principles.map(([Icon, title, text]) => (
              <div
                key={title}
                className="rounded-2xl border border-slate-100 bg-slate-50 p-5"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-emerald-700 shadow-sm">
                  <Icon size={19} />
                </div>

                <h3 className="mt-4 font-black text-slate-900">
                  {title}
                </h3>

                <p className="mt-1 text-sm leading-6 text-slate-500">
                  {text}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* WORKSPACE CTA */}
        <section className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-emerald-600 to-teal-700 p-6 text-white shadow-[0_22px_55px_rgba(7,126,112,.22)] sm:p-9">
          <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">

            <div>
              <div className="flex items-center gap-2 text-xs font-black uppercase tracking-[.18em] text-emerald-100">
                <MessageSquareText size={14} />

                {user?.name
                  ? `Workspace for ${user.name.split(" ")[0]}`
                  : "Your workspace"}
              </div>

              <h2 className="mt-2 text-2xl font-black">
                What would you like to do?
              </h2>

              <p className="mt-1 text-sm text-emerald-50">
                Search knowledge or describe a task and let KnowledgeOS guide
                the next step.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">

              {/* ASK QUESTION */}
              <Link
                to="/chat"
                className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-black text-emerald-700 transition-colors hover:bg-slate-800 hover:!text-white"
              >
                Ask a question
                <Search size={16} />
              </Link>

              {/* CREATE REQUEST */}
              <Link
                to="/requests"
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-black text-emerald-700 transition-colors hover:bg-slate-800 hover:!text-white"
              >
                Create request
                <ArrowRight size={16} />
              </Link>

            </div>
          </div>
        </section>
      </div>
    </Page>
  );
}

function MiniStep({ label, value }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
      <div className="text-[9px] font-black uppercase tracking-widest text-slate-400">
        {label}
      </div>

      <div className="mt-1 text-xs font-black text-slate-800">
        {value}
      </div>
    </div>
  );
}

function Metric({ icon: Icon, value, label }) {
  return (
    <div className="kos-surface rounded-3xl p-5">
      <Icon className="text-emerald-700" size={21} />

      <div className="mt-4 text-2xl font-black text-slate-900">
        {value}
      </div>

      <div className="mt-1 text-sm text-slate-500">
        {label}
      </div>
    </div>
  );
}