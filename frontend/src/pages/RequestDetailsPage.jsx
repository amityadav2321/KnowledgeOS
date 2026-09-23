import { useEffect, useState } from "react";
import { ArrowLeft, CheckCircle2, Clock3, FileText, MessageSquareText, ShieldCheck, UserCheck, XCircle } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import Page from "../components/Page";
import { apiRequest } from "../services/auth";
import { displayLabel } from "../utils/displayLabel";

function stageClass(status) {
  if (status === "COMPLETED") return "bg-emerald-100 text-emerald-700";
  if (status === "ACTIVE") return "bg-blue-100 text-blue-700";
  if (status === "REJECTED") return "bg-rose-100 text-rose-700";
  return "bg-slate-100 text-slate-500";
}

function requesterName(request, user) {
  if (user?.role === "Employee") return "You";
  return request.createdBy?.name || request.employee?.name || "Employee";
}

export default function RequestDetailsPage({ user }) {
  const { id } = useParams();
  const [request, setRequest] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    apiRequest(`/requests/${id}`).then((data) => setRequest(data.request)).catch((err) => setError(err.message || "Unable to load request."));
  }, [id]);

  if (error) return <Page title="Workflow Details"><div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-red-700">{error}</div></Page>;
  if (!request) return <Page title="Workflow Details"><div className="rounded-2xl bg-slate-50 p-8 text-center text-slate-500">Loading workflow...</div></Page>;

  const stages = request.stages || [];
  const audit = request.auditTrail || [];
  const history = request.decisionHistory || [];
  const evidence = request.knowledgeEvidence || [];
  const active = stages.find((stage) => stage.status === "ACTIVE");
  const notes = stages.filter((stage) => stage.decisionNote).map((stage) => ({ stage: stage.key, note: stage.decisionNote, decision: stage.decision }));

  return (
    <Page title="Workflow Tracking" intro="Trace the request from creation through every policy-controlled workflow stage.">
      <div className="space-y-7">
        <Link to="/requests" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-900"><ArrowLeft size={17} /> Back to Request Center</Link>

        <section className="kos-dark-panel overflow-hidden rounded-3xl bg-slate-950 p-7 text-white shadow-xl">
          <div className="flex flex-wrap items-start justify-between gap-5"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h2 className="text-2xl font-bold">{displayLabel(request.intent || "Workflow Request")}</h2><span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-slate-200">{displayLabel(request.department)}</span></div><p className="mt-3 max-w-3xl text-slate-300">{request.rawRequest || request.reason}</p></div><span className={`rounded-full px-4 py-2 text-sm font-bold ${request.status === "REJECTED" ? "bg-rose-400/15 text-rose-200" : request.status === "COMPLETED" ? "bg-emerald-400/15 text-emerald-200" : "bg-blue-400/15 text-blue-200"}`}>{displayLabel(request.status)}</span></div>
          <div className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-4"><Info label="Requester" value={requesterName(request, user)} /><Info label="Department" value={displayLabel(request.department)} /><Info label="Current stage" value={displayLabel(active?.key || "Completed")} /><Info label="Priority" value={displayLabel(request.priority || "NORMAL")} /></div>
        </section>

        {notes.length > 0 && <section className="rounded-3xl border border-amber-200 bg-amber-50 p-7"><div className="flex items-center gap-3"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-amber-700"><MessageSquareText size={19} /></div><div><h2 className="text-xl font-bold text-amber-950">Decision & authority notes</h2><p className="text-sm text-amber-800/70">Messages recorded by managers or department authorities during processing.</p></div></div><div className="mt-5 space-y-3">{notes.map((item) => <div key={`${item.stage}-${item.note}`} className="rounded-2xl bg-white p-4"><div className="flex flex-wrap items-center gap-2"><span className="text-sm font-bold text-slate-800">{item.stage}</span>{item.decision && <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-600">{item.decision}</span>}</div><p className="mt-2 text-sm leading-6 text-slate-700">{item.note}</p></div>)}</div></section>}

        <section className="kos-surface rounded-3xl p-7">
          <div className="mb-7 flex items-center gap-3"><WorkflowIcon /><div><h2 className="text-2xl font-bold">Workflow Timeline</h2><p className="text-sm text-slate-500">Each stage is controlled by the workflow engine.</p></div></div>
          <div className="space-y-4">{stages.map((stage, index) => <div key={`${stage.key}-${index}`} className="flex gap-4"><div className="flex flex-col items-center"><div className={`flex h-10 w-10 items-center justify-center rounded-full ${stage.status === "COMPLETED" ? "bg-emerald-100 text-emerald-700" : stage.status === "REJECTED" ? "bg-rose-100 text-rose-700" : stage.status === "ACTIVE" ? "bg-blue-100 text-blue-700" : "bg-slate-100 text-slate-400"}`}>{stage.status === "COMPLETED" ? <CheckCircle2 size={19} /> : stage.status === "REJECTED" ? <XCircle size={19} /> : stage.status === "ACTIVE" ? <Clock3 size={19} /> : index + 1}</div>{index < stages.length - 1 && <div className="mt-1 h-full min-h-8 w-px bg-slate-200" />}</div><div className="mb-2 flex-1 rounded-2xl border border-slate-100 p-4"><div className="flex flex-wrap items-center justify-between gap-2"><div><h3 className="font-bold">{displayLabel(stage.key)}</h3><p className="mt-1 text-sm text-slate-500">{stage.role}{stage.department ? ` · ${displayLabel(stage.department)}` : ""}</p>{stage.assignedTo?.name && <p className="mt-1 text-xs text-slate-400">Assigned to {stage.assignedTo.name}</p>}</div><span className={`rounded-full px-3 py-1 text-xs font-bold ${stageClass(stage.status)}`}>{displayLabel(stage.status)}</span></div>{stage.decision && <p className="mt-3 text-sm">Decision: <b>{displayLabel(stage.decision)}</b></p>}{stage.decisionNote && <div className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-900"><b>Note:</b> {stage.decisionNote}</div>}{stage.startedAt && <p className="mt-3 text-xs text-slate-400">Started {new Date(stage.startedAt).toLocaleString()}</p>}</div></div>)}</div>
        </section>

        {history.length > 0 && <section className="kos-surface rounded-3xl p-7"><div className="mb-6 flex items-center gap-3"><MessageSquareText className="text-violet-600" /><div><h2 className="text-xl font-bold">Decision history</h2><p className="text-sm text-slate-500">Who made each workflow decision and when.</p></div></div><div className="grid gap-3 md:grid-cols-2">{history.map((event, index) => <div key={`${event.timestamp}-${index}`} className="rounded-2xl border border-slate-100 bg-slate-50 p-4"><div className="flex items-center justify-between gap-3"><span className="font-bold">{displayLabel(event.action)}</span><span className="text-[11px] text-slate-400">{event.timestamp ? new Date(event.timestamp).toLocaleString() : "—"}</span></div><p className="mt-2 text-sm text-slate-500">Stage: {displayLabel(event.stage)}</p>{event.performedBy?.name && <p className="mt-1 text-sm text-slate-500">By: <b>{event.performedBy.name}</b></p>}{event.note && <p className="mt-3 rounded-xl bg-white p-3 text-sm text-slate-700">{event.note}</p>}</div>)}</div></section>}

        <div className="grid gap-7 lg:grid-cols-2">
          <section className="kos-surface rounded-3xl p-7"><div className="mb-6 flex items-center gap-3"><ShieldCheck className="text-emerald-600" /><h2 className="text-2xl font-bold">Audit Trail</h2></div>{audit.length === 0 ? <p className="text-sm text-slate-500">No audit events recorded.</p> : <div className="space-y-4">{audit.map((event, i) => <div key={`${event.timestamp}-${i}`} className="border-l-2 border-slate-200 pl-4"><p className="font-semibold">{event.action}</p><p className="mt-1 text-xs text-slate-500">{event.timestamp ? new Date(event.timestamp).toLocaleString() : "Unknown time"}</p>{event.details?.note && <p className="mt-2 text-sm text-slate-600">{event.details.note}</p>}</div>)}</div>}</section>
          <section className="kos-surface rounded-3xl p-7"><div className="mb-6 flex items-center gap-3"><FileText className="text-blue-600" /><h2 className="text-2xl font-bold">Knowledge Evidence</h2></div>{evidence.length === 0 ? <p className="text-sm text-slate-500">No evidence attached.</p> : <div className="space-y-4">{evidence.map((item, i) => <div key={`${item.source}-${i}`} className="rounded-2xl bg-slate-50 p-4"><p className="font-semibold">{item.title || item.source}</p><p className="mt-2 text-sm text-slate-600">{item.excerpt}</p><p className="mt-2 text-xs text-slate-400">{item.source} · v{item.documentVersion || "1.0"}</p></div>)}</div>}</section>
        </div>
      </div>
    </Page>
  );
}

function Info({ label, value }) { return <div className="rounded-2xl border border-white/10 bg-white/5 p-4"><div className="text-[10px] font-bold uppercase tracking-widest text-slate-500">{label}</div><div className="mt-1 truncate font-bold text-white">{value || "—"}</div></div>; }
function WorkflowIcon() { return <UserCheck className="text-violet-600" />; }
