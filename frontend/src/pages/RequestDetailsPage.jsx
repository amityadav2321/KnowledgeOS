import { useEffect, useState } from "react";
import { ArrowLeft, CheckCircle2, Clock3, FileText, ShieldCheck, UserCheck, XCircle } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import Page from "../components/Page";
import { apiRequest } from "../services/auth";

function stageClass(status) {
  if (status === "COMPLETED") return "bg-emerald-100 text-emerald-700";
  if (status === "ACTIVE") return "bg-blue-100 text-blue-700";
  if (status === "REJECTED") return "bg-rose-100 text-rose-700";
  return "bg-slate-100 text-slate-500";
}

export default function RequestDetailsPage() {
  const { id } = useParams();
  const [request, setRequest] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    apiRequest(`/requests/${id}`)
      .then((data) => setRequest(data.request))
      .catch((err) => setError(err.message || "Unable to load request."));
  }, [id]);

  if (error) return <Page title="Workflow Details"><div className="rounded-2xl bg-red-50 p-5 text-red-700">{error}</div></Page>;
  if (!request) return <Page title="Workflow Details"><div className="rounded-2xl bg-slate-50 p-8 text-center text-slate-500">Loading workflow...</div></Page>;

  const stages = request.stages || [];
  const audit = request.auditTrail || [];
  const evidence = request.knowledgeEvidence || [];

  return (
    <Page title="Workflow Tracking" intro="Trace the request from creation through every policy-controlled workflow stage.">
      <div className="space-y-7">
        <Link to="/requests" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-900"><ArrowLeft size={17} /> Back to Request Center</Link>

        <section className="rounded-3xl bg-white p-7 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-5">
            <div><div className="flex flex-wrap items-center gap-2"><h2 className="text-2xl font-bold">{request.intent || "Workflow Request"}</h2><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold">{request.department}</span></div><p className="mt-3 max-w-3xl text-slate-600">{request.rawRequest || request.reason}</p></div>
            <span className="rounded-full bg-blue-100 px-4 py-2 text-sm font-bold text-blue-700">{request.status}</span>
          </div>
          <div className="mt-6 grid gap-4 md:grid-cols-4"><div><span className="text-xs text-slate-500">Workflow</span><p className="font-semibold">{request.workflowId}</p></div><div><span className="text-xs text-slate-500">Version</span><p className="font-semibold">v{request.workflowVersion || 1}</p></div><div><span className="text-xs text-slate-500">Current Stage</span><p className="font-semibold">{request.currentStage || "—"}</p></div><div><span className="text-xs text-slate-500">Confidence</span><p className="font-semibold">{Math.round((request.confidence || 0) * 100)}%</p></div></div>
        </section>

        <section className="rounded-3xl bg-white p-7 shadow-sm">
          <div className="mb-7 flex items-center gap-3"><WorkflowIcon /><div><h2 className="text-2xl font-bold">Workflow Timeline</h2><p className="text-sm text-slate-500">Each stage is controlled by the workflow engine.</p></div></div>
          <div className="space-y-4">
            {stages.map((stage, index) => <div key={stage.key} className="flex gap-4"><div className="flex flex-col items-center"><div className={`flex h-10 w-10 items-center justify-center rounded-full ${stage.status === "COMPLETED" ? "bg-emerald-100 text-emerald-700" : stage.status === "ACTIVE" ? "bg-blue-100 text-blue-700" : "bg-slate-100 text-slate-400"}`}>{stage.status === "COMPLETED" ? <CheckCircle2 size={19} /> : stage.status === "ACTIVE" ? <Clock3 size={19} /> : index + 1}</div>{index < stages.length - 1 && <div className="mt-1 h-full min-h-8 w-px bg-slate-200" />}</div><div className="mb-2 flex-1 rounded-2xl border border-slate-100 p-4"><div className="flex flex-wrap items-center justify-between gap-2"><div><h3 className="font-bold">{stage.key}</h3><p className="mt-1 text-sm text-slate-500">{stage.role} · {stage.department}</p></div><span className={`rounded-full px-3 py-1 text-xs font-bold ${stageClass(stage.status)}`}>{stage.status}</span></div>{stage.decision && <p className="mt-3 text-sm">Decision: <b>{stage.decision}</b></p>}{stage.decisionNote && <p className="mt-1 text-sm text-slate-600">Note: {stage.decisionNote}</p>}{stage.startedAt && <p className="mt-3 text-xs text-slate-400">Started {new Date(stage.startedAt).toLocaleString()}</p>}</div></div>)}
          </div>
        </section>

        <div className="grid gap-7 lg:grid-cols-2">
          <section className="rounded-3xl bg-white p-7 shadow-sm"><div className="mb-6 flex items-center gap-3"><ShieldCheck className="text-emerald-600" /><h2 className="text-2xl font-bold">Audit Trail</h2></div>{audit.length === 0 ? <p className="text-sm text-slate-500">No audit events recorded.</p> : <div className="space-y-4">{audit.map((event, i) => <div key={`${event.timestamp}-${i}`} className="border-l-2 border-slate-200 pl-4"><p className="font-semibold">{event.action}</p><p className="mt-1 text-xs text-slate-500">{event.timestamp ? new Date(event.timestamp).toLocaleString() : "Unknown time"}</p>{event.details?.note && <p className="mt-2 text-sm text-slate-600">{event.details.note}</p>}</div>)}</div>}</section>
          <section className="rounded-3xl bg-white p-7 shadow-sm"><div className="mb-6 flex items-center gap-3"><FileText className="text-blue-600" /><h2 className="text-2xl font-bold">Knowledge Evidence</h2></div>{evidence.length === 0 ? <p className="text-sm text-slate-500">No evidence attached.</p> : <div className="space-y-4">{evidence.map((item, i) => <div key={`${item.source}-${i}`} className="rounded-2xl bg-slate-50 p-4"><p className="font-semibold">{item.title || item.source}</p><p className="mt-2 text-sm text-slate-600">{item.excerpt}</p><p className="mt-2 text-xs text-slate-400">{item.source} · v{item.documentVersion || "1.0"}</p></div>)}</div>}</section>
        </div>
      </div>
    </Page>
  );
}

function WorkflowIcon() { return <UserCheck className="text-violet-600" />; }
