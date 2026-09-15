import { ArrowRight, Bot, BrainCircuit, CheckCircle2, FileSearch, GitBranch, LockKeyhole, MessageSquareText, Search, ShieldCheck, Sparkles, Workflow } from "lucide-react";
import { Link } from "react-router-dom";
import Page from "../components/Page";

const workflowCards = [
  { title: "Leave & HR", text: "Understand leave policy, then route the request through the right approval path." },
  { title: "IT & Access", text: "Separate standard service requests from sensitive access and security operations." },
  { title: "Finance & Procurement", text: "Ground reimbursements and purchases in enterprise policy before routing." },
  { title: "Security & Facilities", text: "Prioritize incidents and workplace issues with department-aware processing." },
];

const principles = [
  [ShieldCheck, "Grounded knowledge", "Answers are tied to governed enterprise documents rather than unsupported model memory."],
  [BrainCircuit, "Intent understanding", "Natural-language requests are converted into structured intent, entities, priority and department signals."],
  [GitBranch, "Deterministic routing", "The workflow policy engine decides the route. AI does not invent approvals or workflow steps."],
  [LockKeyhole, "Auditable execution", "Every decision, note, stage transition and outcome can be traced through the request lifecycle."],
];

export default function HomePage({ user }) {
  return (
    <Page title="KnowledgeOS" intro="Enterprise knowledge intelligence connected to policy-controlled workflows.">
      <div className="space-y-10 pb-8">
        <section className="relative overflow-hidden rounded-[2rem] bg-slate-950 px-7 py-10 text-white shadow-2xl sm:px-10 sm:py-14 lg:px-14 lg:py-16">
          <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-emerald-500/20 blur-3xl" />
          <div className="absolute -bottom-40 left-1/4 h-96 w-96 rounded-full bg-cyan-400/10 blur-3xl" />
          <div className="relative grid gap-12 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs font-bold uppercase tracking-[0.18em] text-emerald-300"><Sparkles size={14} /> Enterprise Knowledge Intelligence</div>
              <h2 className="mt-7 max-w-4xl text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">Turn organizational knowledge into <span className="text-emerald-300">action.</span></h2>
              <p className="mt-6 max-w-2xl text-base leading-8 text-slate-300 sm:text-lg">KnowledgeOS brings governed documents, grounded AI understanding and deterministic workflow automation into one operational layer.</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link to="/chat" className="inline-flex items-center gap-2 rounded-2xl bg-emerald-500 px-6 py-3.5 text-sm font-extrabold text-slate-950 shadow-lg shadow-emerald-950/30 hover:bg-emerald-400">Ask KnowledgeOS <ArrowRight size={17} /></Link>
                <Link to="/requests" className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-6 py-3.5 text-sm font-bold text-white hover:bg-white/10"><Workflow size={17} /> Start a workflow</Link>
              </div>
              <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-xs font-semibold text-slate-400"><span className="inline-flex items-center gap-2"><CheckCircle2 size={14} className="text-emerald-300" /> Local RAG + governed sources</span><span className="inline-flex items-center gap-2"><CheckCircle2 size={14} className="text-emerald-300" /> Policy-controlled routing</span><span className="inline-flex items-center gap-2"><CheckCircle2 size={14} className="text-emerald-300" /> Full request traceability</span></div>
            </div>

            <div className="relative">
              <div className="rounded-[1.75rem] border border-white/10 bg-white/[0.06] p-5 shadow-2xl backdrop-blur-xl sm:p-6">
                <div className="flex items-center justify-between border-b border-white/10 pb-4"><div className="flex items-center gap-3"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-400/15 text-emerald-300"><Bot size={19} /></div><div><div className="text-sm font-bold">KnowledgeOS Intelligence</div><div className="text-[11px] text-slate-400">Understand → Ground → Route</div></div></div><span className="rounded-full bg-emerald-400/10 px-2.5 py-1 text-[10px] font-bold text-emerald-300">ONLINE</span></div>
                <div className="mt-5 rounded-2xl bg-slate-900/80 p-4"><div className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Natural language request</div><p className="mt-2 text-sm leading-6 text-slate-200">“I need approval for a company purchase.”</p></div>
                <div className="my-4 flex justify-center text-slate-600"><ArrowRight className="rotate-90" size={18} /></div>
                <div className="grid gap-2 sm:grid-cols-3"><MiniStep label="Intent" value="Purchase" /><MiniStep label="Grounding" value="Policy" /><MiniStep label="Route" value="Approval" /></div>
                <div className="mt-4 rounded-2xl border border-emerald-400/15 bg-emerald-400/5 p-4"><div className="flex items-center gap-2 text-xs font-bold text-emerald-300"><ShieldCheck size={14} /> Deterministic workflow decision</div><p className="mt-2 text-xs leading-5 text-slate-400">The rules engine applies the configured enterprise policy and records why the route was selected.</p></div>
              </div>
            </div>
          </div>
        </section>

        <section className="grid gap-5 md:grid-cols-3">
          <Metric icon={FileSearch} value="Governed" label="Enterprise knowledge" />
          <Metric icon={BrainCircuit} value="AI-assisted" label="Request understanding" />
          <Metric icon={Workflow} value="Policy-driven" label="Workflow execution" />
        </section>

        <section>
          <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between"><div><div className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-600">Operational coverage</div><h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-950">One platform. Every department.</h2></div><p className="max-w-xl text-sm leading-6 text-slate-500">Each workspace is role-aware, so employees, managers, processors and administrators see the information required for their responsibility.</p></div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{workflowCards.map((card, index) => <div key={card.title} className="group rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:border-emerald-200 hover:shadow-xl"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-950 text-sm font-extrabold text-white">0{index + 1}</div><h3 className="mt-5 text-lg font-extrabold">{card.title}</h3><p className="mt-2 text-sm leading-6 text-slate-500">{card.text}</p><div className="mt-5 h-1 w-10 rounded-full bg-emerald-500 transition-all group-hover:w-20" /></div>)}</div>
        </section>

        <section className="rounded-[2rem] border border-slate-200 bg-white p-7 shadow-sm sm:p-9">
          <div className="mb-7"><div className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-600">Built for trust</div><h2 className="mt-2 text-3xl font-extrabold tracking-tight">Intelligence with boundaries.</h2><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">KnowledgeOS separates language understanding from business-rule execution so automation remains explainable and controllable.</p></div>
          <div className="grid gap-4 md:grid-cols-2">{principles.map(([Icon, title, text]) => <div key={title} className="rounded-2xl border border-slate-100 bg-slate-50 p-5"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-emerald-600 shadow-sm"><Icon size={19} /></div><h3 className="mt-4 font-extrabold">{title}</h3><p className="mt-1 text-sm leading-6 text-slate-500">{text}</p></div>)}</div>
        </section>

        <section className="relative overflow-hidden rounded-[2rem] bg-emerald-600 p-7 text-white shadow-xl sm:p-9"><div className="absolute -right-20 -top-24 h-64 w-64 rounded-full bg-white/10 blur-3xl" /><div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between"><div><div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-emerald-100"><MessageSquareText size={14} /> {user?.name ? `Workspace for ${user.name.split(" ")[0]}` : "Your workspace"}</div><h2 className="mt-2 text-2xl font-extrabold">What would you like to do?</h2><p className="mt-1 text-sm text-emerald-50">Search knowledge or describe a task and let KnowledgeOS guide the next step.</p></div><div className="flex flex-wrap gap-3"><Link to="/chat" className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-extrabold text-emerald-700 hover:bg-emerald-50">Ask a question <Search size={16} /></Link><Link to="/requests" className="inline-flex items-center gap-2 rounded-xl bg-slate-950 px-5 py-3 text-sm font-extrabold text-white hover:bg-slate-900">Create request <ArrowRight size={16} /></Link></div></div></section>
      </div>
    </Page>
  );
}

function MiniStep({ label, value }) { return <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3"><div className="text-[9px] font-bold uppercase tracking-widest text-slate-500">{label}</div><div className="mt-1 text-xs font-bold text-slate-200">{value}</div></div>; }
function Metric({ icon: Icon, value, label }) { return <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"><Icon className="text-emerald-600" size={21} /><div className="mt-4 text-2xl font-extrabold">{value}</div><div className="mt-1 text-sm text-slate-500">{label}</div></div>; }
