import { useEffect, useMemo, useState } from "react";
import { Activity, AlertTriangle, ArrowRight, BookOpen, CheckCircle2, Clock3, Database, FileCheck2, GitBranch, LockKeyhole, MessageSquareText, Server, ShieldCheck, Sparkles, Users, Workflow, Wrench } from "lucide-react";
import { Link } from "react-router-dom";
import Page from "../components/Page";
import { apiRequest } from "../services/auth";

const DEPARTMENTS = {
  HR: { label: "Human Resources", description: "People operations, leave, attendance and employee support", workflows: ["Leave Requests", "Work From Home", "HR Processing"] },
  IT: { label: "Information Technology", description: "IT services, devices and standard access management", workflows: ["IT Service", "Access Requests", "Device Support"] },
  INFORMATION_SECURITY: { label: "Information Security", description: "Security incidents, sensitive access and escalation", workflows: ["Security Incidents", "Sensitive Access", "Security Escalations"] },
  FINANCE_PROCUREMENT: { label: "Finance & Procurement", description: "Reimbursements, purchases and financial processing", workflows: ["Reimbursements", "Purchases", "Procurement Processing"] },
  ADMINISTRATION_FACILITIES: { label: "Administration & Facilities", description: "Maintenance, workplace services and safety", workflows: ["Maintenance", "Facilities", "Safety Reports"] },
};

const ROLES = {
  Employee: { title: "My Workspace", subtitle: "Your private view of knowledge, requests and personal workflow activity.", focus: "personal", primary: "My requests", icon: Users },
  "Reporting Manager": { title: "Manager Control Center", subtitle: "Review requests from your reporting team and make accountable decisions.", focus: "manager", primary: "Approval queue", icon: CheckCircle2 },
  "Department Processor": { title: "Department Operations", subtitle: "Process only active work that belongs to your department.", focus: "processor", primary: "Processing queue", icon: Wrench },
  "Department Head": { title: "Department Command Center", subtitle: "Oversee department workload, escalations and decisions requiring leadership.", focus: "head", primary: "Department oversight", icon: ShieldCheck },
  "HR Administrator": { title: "HR Administration", subtitle: "Manage HR workflow processing and employee-facing decisions.", focus: "hr", primary: "HR operations", icon: Users },
  "Knowledge Administrator": { title: "Knowledge Governance", subtitle: "Maintain document quality, versions, indexing and enterprise knowledge readiness.", focus: "knowledge", primary: "Knowledge repository", icon: Database },
  "System Administrator": { title: "System Operations", subtitle: "Monitor the complete KnowledgeOS platform, workflow estate and knowledge services.", focus: "system", primary: "Platform health", icon: Server },
  Manager: { title: "Manager Control Center", subtitle: "Review requests from your reporting team and make accountable decisions.", focus: "manager", primary: "Approval queue", icon: CheckCircle2 },
  Administrator: { title: "Operations Center", subtitle: "Oversee enterprise workflow activity and operational services.", focus: "system", primary: "Operations", icon: ShieldCheck },
};

function requesterName(request, user) {
  if (user?.role === "Employee") return "You";
  return request.createdBy?.name || request.employee?.name || "Employee";
}

function latestNote(request) {
  return [...(request.stages || [])].reverse().find((stage) => stage.decisionNote)?.decisionNote || "";
}

function relevantToRole(request, user) {
  if (user?.role === "Employee") return String(request.createdBy?._id || request.createdBy) === String(user.id);
  if (user?.role === "System Administrator" || user?.role === "Administrator") return true;
  const active = request.stages?.find((stage) => stage.status === "ACTIVE");
  if (!active) return false;
  if (["Reporting Manager", "Manager"].includes(user?.role)) return active.role === "Reporting Manager";
  if (user?.role === "Department Processor") return active.role === "Department Processor" && active.department === user.department;
  if (user?.role === "Department Head") return active.role === "Department Head" && active.department === user.department;
  if (user?.role === "HR Administrator") return active.role === "HR Administrator" && user.department === "HR";
  return false;
}

export default function DashboardPage({ user }) {
  const [requests, setRequests] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const config = ROLES[user?.role] || ROLES.Employee;
  const Icon = config.icon;
  const department = DEPARTMENTS[user?.department] || { label: user?.department || "Enterprise", description: "Enterprise KnowledgeOS operations", workflows: [] };

  useEffect(() => {
    let mounted = true;
    const requestsNeeded = !["Knowledge Administrator"].includes(user?.role);
    Promise.all([
      requestsNeeded ? apiRequest("/requests") : Promise.resolve({ requests: [] }),
      apiRequest("/knowledge/documents"),
    ]).then(([requestData, documentData]) => {
      if (!mounted) return;
      setRequests(requestData.requests || []);
      setDocuments(documentData.documents || []);
    }).catch((err) => mounted && setError(err.message || "Unable to load dashboard data.")).finally(() => mounted && setLoading(false));
    return () => { mounted = false; };
  }, [user?.role]);

  const visible = useMemo(() => requests.filter((request) => relevantToRole(request, user)), [requests, user]);
  const metrics = useMemo(() => ({
    total: visible.length,
    active: visible.filter((request) => ["PENDING", "IN_PROGRESS"].includes(request.status)).length,
    completed: visible.filter((request) => ["COMPLETED", "APPROVED"].includes(request.status)).length,
    rejected: visible.filter((request) => request.status === "REJECTED").length,
    actionable: visible.filter((request) => request.stages?.some((stage) => stage.status === "ACTIVE")).length,
  }), [visible]);
  const uniqueDocs = new Set(documents.map((document) => document.document_id).filter(Boolean)).size;

  const stats = config.focus === "knowledge"
    ? [["Knowledge Assets", uniqueDocs, BookOpen], ["Indexed Versions", documents.length, FileCheck2], ["Departments", new Set(documents.map((d) => d.department).filter(Boolean)).size, GitBranch], ["Repository", "Ready", CheckCircle2]]
    : config.focus === "system"
      ? [["Requests", metrics.total, Workflow], ["Active Workflows", metrics.active, Activity], ["Knowledge Assets", uniqueDocs, Database], ["Platform", "Operational", Server]]
      : [["Visible Requests", metrics.total, Workflow], ["Action Required", metrics.actionable, Clock3], ["Completed", metrics.completed, CheckCircle2], ["Rejected", metrics.rejected, AlertTriangle]];

  const heading = config.focus === "personal" ? "My Requests" : config.focus === "manager" ? "Team Approval Queue" : config.focus === "processor" ? `${department.label} Processing Queue` : config.focus === "head" ? `${department.label} Oversight` : config.focus === "hr" ? "HR Processing Queue" : config.focus === "knowledge" ? "Knowledge Health" : "Platform Activity";
  const helper = config.focus === "personal" ? "Only your own requests are visible here." : config.focus === "knowledge" ? "Only knowledge-governance information is shown for this role." : "Only information relevant to this role and operating department is shown.";

  return (
    <Page title={config.title} intro={config.subtitle}>
      <div className="space-y-8">
        {error && <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}

        <section className="relative overflow-hidden rounded-[2rem] bg-slate-950 p-7 text-white shadow-2xl sm:p-9">
          <div className="absolute -right-24 -top-28 h-72 w-72 rounded-full bg-emerald-500/20 blur-3xl" />
          <div className="absolute -bottom-32 left-1/3 h-64 w-64 rounded-full bg-cyan-400/10 blur-3xl" />
          <div className="relative flex flex-col gap-7 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3.5 py-2 text-xs font-bold uppercase tracking-widest text-emerald-300"><Icon size={14} /> {user?.role || "Employee"}</div>
              <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Welcome back, {user?.name?.split(" ")[0] || "there"}.</h2>
              <p className="mt-3 text-sm leading-7 text-slate-300 sm:text-base">{department.label} <span className="text-slate-500">·</span> {department.description}</p>
            </div>
            <div className="min-w-[210px] rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur">
              <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">Primary workspace</div>
              <div className="mt-2 text-lg font-bold">{config.primary}</div>
              <div className="mt-1 text-xs text-slate-400">Role-scoped access</div>
            </div>
          </div>
        </section>

        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
          {stats.map(([label, value, StatIcon]) => <div key={label} className="group rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-xl"><div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-950 text-white"><StatIcon size={19} /></div><div className="mt-5 text-3xl font-extrabold tracking-tight">{loading ? "…" : value}</div><div className="mt-1 text-sm text-slate-500">{label}</div></div>)}
        </div>

        {config.focus === "personal" && <section className="grid gap-5 md:grid-cols-3"><DashboardLink icon={Sparkles} title="Ask KnowledgeOS" text="Understand a policy before you act." href="/chat" /><DashboardLink icon={Workflow} title="Start a Request" text="Turn a need into a tracked workflow." href="/requests" /><DashboardLink icon={BookOpen} title="Knowledge Repository" text="Read governed policies and procedures." href="/documents" /></section>}

        {config.focus === "knowledge" && <section className="rounded-3xl border border-indigo-100 bg-white p-7 shadow-sm"><div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between"><div className="flex items-start gap-4"><div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600"><Database size={22} /></div><div><h2 className="text-xl font-bold">Knowledge governance</h2><p className="mt-1 max-w-xl text-sm leading-6 text-slate-500">Manage governed PDFs, indexing and document quality signals without exposing workflow operations that are outside your role.</p></div></div><Link to="/documents" className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-950 px-5 py-3 text-sm font-bold text-white">Open Repository <ArrowRight size={16} /></Link></div></section>}

        {config.focus === "system" && <section className="grid gap-5 md:grid-cols-3"><SystemCard icon={Server} title="Backend API" text="Authenticated application services" /><SystemCard icon={Database} title="Knowledge Index" text={`${uniqueDocs || "Enterprise"} governed knowledge assets`} /><SystemCard icon={LockKeyhole} title="Workflow Engine" text="Deterministic policy-controlled routing" /></section>}

        <div className="grid gap-8 lg:grid-cols-[1.35fr_0.65fr]">
          <section className="rounded-3xl border border-slate-200 bg-white p-7 shadow-sm">
            <div className="mb-6 flex items-start justify-between gap-4"><div><h2 className="text-2xl font-bold">{heading}</h2><p className="mt-1 text-sm text-slate-500">{helper}</p></div><Activity className="text-emerald-600" /></div>
            {visible.length === 0 ? <div className="rounded-2xl bg-slate-50 p-10 text-center"><CheckCircle2 className="mx-auto h-9 w-9 text-emerald-500" /><p className="mt-3 text-sm font-semibold text-slate-600">No requests currently require your attention.</p></div> : <div className="space-y-3">{visible.slice(0, 6).map((request) => { const active = request.stages?.find((stage) => stage.status === "ACTIVE"); const note = latestNote(request); return <Link key={request._id} to={`/requests/${request._id}`} className="block rounded-2xl border border-slate-100 p-4 transition hover:border-emerald-200 hover:shadow-sm"><div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><span className="font-bold">{request.intent || request.requestType || "Workflow Request"}</span><span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold">{request.priority || "NORMAL"}</span></div><p className="mt-1 text-sm text-slate-500">{request.rawRequest || request.reason}</p></div><span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">{request.status}</span></div><div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-500"><span><b className="text-slate-700">Requester:</b> {requesterName(request, user)}</span><span><b className="text-slate-700">Stage:</b> {active?.key || "Complete"}</span>{active && <span><b className="text-slate-700">Owner:</b> {active.role}</span>}</div>{note && <div className="mt-3 flex gap-2 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800"><MessageSquareText size={14} className="mt-0.5 shrink-0" /><span><b>Note:</b> {note}</span></div>}</Link>; })}</div>}
          </section>

          <section className="rounded-3xl border border-slate-200 bg-white p-7 shadow-sm"><div className="mb-5 flex items-center gap-3"><ShieldCheck className="text-emerald-600" /><div><h2 className="text-xl font-bold">Department scope</h2><p className="text-xs text-slate-500">Your operating context</p></div></div><div className="rounded-2xl bg-slate-50 p-5"><div className="text-xs font-bold uppercase tracking-widest text-slate-400">Department</div><div className="mt-2 text-lg font-extrabold">{department.label}</div><p className="mt-2 text-sm leading-6 text-slate-500">{department.description}</p></div>{department.workflows.length > 0 && <div className="mt-5 space-y-2">{department.workflows.map((workflow) => <div key={workflow} className="flex items-center gap-3 rounded-xl border border-slate-100 px-3 py-3 text-sm"><CheckCircle2 size={16} className="text-emerald-600" />{workflow}</div>)}</div>}</section>
        </div>

        {config.focus !== "knowledge" && <section className="rounded-3xl border border-slate-200 bg-white p-7 shadow-sm"><div className="flex items-center gap-3"><Activity className="text-emerald-600" /><div><h2 className="text-xl font-bold">Operational Summary</h2><p className="text-sm text-slate-500">A compact view of activity available to your role.</p></div></div><div className="mt-6 grid gap-4 sm:grid-cols-3"><SummaryCard icon={Clock3} label="Active" value={loading ? "…" : metrics.active} /><SummaryCard icon={CheckCircle2} label="Completed" value={loading ? "…" : metrics.completed} /><SummaryCard icon={AlertTriangle} label="Rejected" value={loading ? "…" : metrics.rejected} /></div></section>}
      </div>
    </Page>
  );
}

function DashboardLink({ icon: Icon, title, text, href }) { return <Link to={href} className="group rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:border-emerald-200 hover:shadow-xl"><Icon className="text-emerald-600" /><h3 className="mt-4 font-bold">{title}</h3><p className="mt-1 text-sm leading-6 text-slate-500">{text}</p><span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-slate-400 group-hover:text-emerald-600">Open <ArrowRight size={13} /></span></Link>; }
function SystemCard({ icon: Icon, title, text }) { return <div className="rounded-3xl bg-slate-950 p-6 text-white shadow-lg"><Icon className="text-emerald-300" /><h3 className="mt-4 font-bold">{title}</h3><p className="mt-1 text-sm text-slate-400">{text}</p></div>; }
function SummaryCard({ icon: Icon, label, value }) { return <div className="rounded-2xl bg-slate-50 p-5"><Icon className="text-slate-700" size={20} /><div className="mt-3 text-2xl font-extrabold">{value}</div><div className="text-sm text-slate-500">{label}</div></div>; }
