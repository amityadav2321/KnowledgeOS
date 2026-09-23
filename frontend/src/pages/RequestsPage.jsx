import { useEffect, useState } from "react";
import { CheckCircle2, Clock3, ExternalLink, MessageSquareText, Send, XCircle, Zap } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import Page from "../components/Page";
import { apiRequest, can } from "../services/auth";
import { displayLabel } from "../utils/displayLabel";

const statusClass = {
  IN_PROGRESS: "bg-blue-100 text-blue-700",
  PENDING: "bg-amber-100 text-amber-700",
  APPROVED: "bg-emerald-100 text-emerald-700",
  REJECTED: "bg-rose-100 text-rose-700",
  COMPLETED: "bg-slate-100 text-slate-700",
  CANCELLED: "bg-slate-100 text-slate-500",
};

function canActOnStage(user, stage) {
  if (!user || !stage || stage.status !== "ACTIVE") return false;
  if (stage.role === "Reporting Manager") return ["Reporting Manager", "Manager"].includes(user.role);
  if (stage.role === "Department Processor") return user.role === "Department Processor" && user.department === stage.department;
  if (stage.role === "Department Head") return user.role === "Department Head" && (!stage.department || user.department === stage.department);
  if (stage.role === "HR Administrator") return user.role === "HR Administrator" && user.department === "HR";
  return false;
}

function requesterName(run, user) {
  if (user?.role === "Employee") return "You";
  return run.createdBy?.name || run.employee?.name || "Employee";
}

function latestNote(run) {
  return [...(run.stages || [])].reverse().find((stage) => stage.decisionNote)?.decisionNote || "";
}

export default function RequestsPage({ user }) {
  const [searchParams] = useSearchParams();
  const [request, setRequest] = useState("");
  const [preview, setPreview] = useState(null);
  const [runs, setRuns] = useState([]);
  const [summary, setSummary] = useState({ total: 0, active: 0, actionable: 0, completed: 0, rejected: 0 });
  const [noteDrafts, setNoteDrafts] = useState({});
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [actingId, setActingId] = useState("");

  const errorMessage = (err) => err.message === "Failed to fetch" ? "Backend is unavailable." : err.message;

  useEffect(() => {
    const text = searchParams.get("text");
    if (text) setRequest(text);
  }, [searchParams]);

  async function load() {
    try { setError(""); const data = await apiRequest("/requests"); setRuns(data.requests || []); setSummary(data.summary || { total: 0, active: 0, actionable: 0, completed: 0, rejected: 0 }); }
    catch (err) { setError(errorMessage(err)); }
  }

  useEffect(() => { load(); }, []);

  async function analyze(event) {
    event.preventDefault();
    if (request.trim().length < 3) return;
    try {
      setLoading(true); setError("");
      const data = await apiRequest("/requests/analyze", { method: "POST", body: JSON.stringify({ request: request.trim(), top_k: 5 }) });
      setPreview(data);
    } catch (err) { setError(errorMessage(err)); }
    finally { setLoading(false); }
  }

  async function submit() {
    if (!request.trim()) return;
    try {
      setSubmitting(true); setError("");
      await apiRequest("/requests", { method: "POST", body: JSON.stringify({ request: request.trim(), top_k: 5 }) });
      setRequest(""); setPreview(null); await load();
    } catch (err) { setError(errorMessage(err)); }
    finally { setSubmitting(false); }
  }

  async function act(id, action) {
    const note = String(noteDrafts[id] || "").trim();
    if (action === "REJECT" && !note) {
      setError("Please add a reason before rejecting a request. The requester will be able to see this note.");
      return;
    }
    try {
      setActingId(id); setError("");
      await apiRequest(`/requests/${id}/action`, { method: "POST", body: JSON.stringify({ action, note }) });
      setNoteDrafts((current) => ({ ...current, [id]: "" }));
      await load();
    } catch (err) { setError(errorMessage(err)); }
    finally { setActingId(""); }
  }

  const counts = [
    ["Total", summary.total, MessageSquareText, "bg-teal-50 text-teal-700"],
    ["In Progress", summary.active, Clock3, "bg-sky-50 text-sky-700"],
    ["Completed", summary.completed, CheckCircle2, "bg-emerald-50 text-emerald-700"],
    ["Rejected", summary.rejected, XCircle, "bg-rose-50 text-rose-700"],
  ];

  const isEmployee = user.role === "Employee";
  const queueTitle = isEmployee ? "My Requests" : "Role Queue";
  const queueIntro = isEmployee
    ? "Track your requests and read decisions or notes from the responsible authority."
    : "Only requests relevant to your current responsibility are shown, with clear requester ownership.";

  return (
    <Page title="Request Center" intro="Describe what you need in natural language. KnowledgeOS understands, grounds, routes, and tracks the request.">
      <div className="space-y-8">
        <div className="grid gap-5 md:grid-cols-4">
          {counts.map(([label, value, Icon, tone]) => <div key={label} className="kos-surface rounded-3xl p-5 sm:p-6"><div className={`mb-5 flex h-11 w-11 items-center justify-center rounded-2xl ${tone}`}><Icon size={19} /></div><div className="text-3xl font-extrabold tracking-tight">{value}</div><div className="mt-1 text-sm font-medium text-slate-500">{label}</div></div>)}
        </div>

        {isEmployee && (
          <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white p-7 shadow-xl">
            <div className="flex items-center gap-3"><div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700"><Zap size={21} /></div><div><h2 className="text-2xl font-bold">What do you need?</h2><p className="text-sm text-slate-500">Describe the task, problem, or service you need.</p></div></div>
            <form onSubmit={analyze} className="mt-6"><textarea value={request} onChange={(event) => setRequest(event.target.value)} rows={4} required placeholder="Describe your request..." className="w-full rounded-2xl border border-slate-200 p-4 outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-50" /><div className="mt-4 flex flex-wrap gap-3"><button type="submit" disabled={loading} className="flex items-center gap-2 rounded-2xl bg-emerald-700 px-6 py-3 font-semibold text-white transition-colors cursor-pointer hover:bg-slate-200 hover:!text-emerald-700 disabled:opacity-60"><Zap size={17} />{loading ? "Analyzing..." : "Analyze Request"}</button>{preview?.workflow && <button type="button" disabled={submitting} onClick={submit} className="flex items-center gap-2 rounded-2xl bg-emerald-700 !text-white px-6 py-3 font-semibold cursor-pointer  transition-colors hover:bg-slate-200 hover:!text-emerald-700 disabled:opacity-60"><Send size={17} />{submitting ? "Submitting..." : "Create Workflow"}</button>}</div></form>
            {preview && <div className="mt-7 grid gap-5 lg:grid-cols-2"><div className="rounded-2xl bg-slate-50 p-5"><h3 className="font-bold">AI Understanding</h3><div className="mt-4 grid gap-3 text-sm sm:grid-cols-2"><div><span className="text-slate-500">Intent</span><div className="font-semibold">{displayLabel(preview.analysis?.intent)}</div></div><div><span className="text-slate-500">Department</span><div className="font-semibold">{displayLabel(preview.analysis?.department)}</div></div><div><span className="text-slate-500">Priority</span><div className="font-semibold">{displayLabel(preview.analysis?.priority)}</div></div><div><span className="text-slate-500">Confidence</span><div className="font-semibold">{Math.round((preview.analysis?.confidence || 0) * 100)}%</div></div></div><p className="mt-4 text-sm text-slate-600">{preview.analysis?.explanation || "No explanation returned."}</p></div><div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-5"><h3 className="font-bold">{preview.workflow ? "Recommended Workflow" : "Knowledge Query"}</h3>{preview.workflow ? <><p className="mt-1 text-sm text-slate-600">{preview.workflow.policyReason || "Route selected by the deterministic workflow policy engine."}</p><div className="mt-4 space-y-2">{(preview.workflow.stages || []).map((stage, index) => <div key={stage.key || index} className="rounded-xl bg-white p-3 text-sm"><span className="font-semibold">{index + 1}. {displayLabel(stage.key || "Stage")}</span><span className="ml-2 text-slate-500">{displayLabel(stage.role || "Role")} · {displayLabel(stage.department || "Organization")}</span></div>)}</div></> : <p className="mt-2 text-sm text-slate-600">No workflow will be created for a knowledge-only question.</p>}</div></div>}
          </section>
        )}

        {error && <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-red-700">{error}</div>}

        <section className="rounded-3xl border border-slate-200 bg-white p-7 shadow-xl">
          <div className="mb-6 flex items-start justify-between gap-4"><div><h2 className="text-2xl font-bold">{queueTitle}</h2><p className="text-sm text-slate-500">{queueIntro}</p></div><MessageSquareText className="hidden text-emerald-600 sm:block" /></div>
          {runs.length === 0 ? <div className="rounded-2xl bg-slate-50 p-10 text-center text-slate-500">No requests found.</div> : <div className="space-y-4">
            {runs.map((run) => {
              const active = run.stages?.find((stage) => stage.status === "ACTIVE");
              const actionable = can(user, "approve") && canActOnStage(user, active);
              const previousNote = latestNote(run);
              const requester = requesterName(run, user);
              return <article key={run._id} className="rounded-2xl border border-slate-200 p-5 transition hover:border-emerald-200 hover:shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-4"><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h3 className="font-bold">{displayLabel(run.intent || run.requestType || "Request")}</h3><span className="rounded-full bg-slate-100 px-3 py-1 text-xs">{displayLabel(run.department)}</span><span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">{displayLabel(run.priority || "NORMAL")}</span></div><p className="mt-2 text-slate-600">{run.rawRequest || run.reason || "—"}</p><div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-500"><span><b className="text-slate-700">Requester:</b> {requester}</span><span><b className="text-slate-700">Stage:</b> {displayLabel(active?.key || run.currentStage)}</span>{active && <span><b className="text-slate-700">Owner:</b> {active.role}</span>}</div></div><span className={`rounded-full px-4 py-2 text-xs font-bold ${statusClass[run.status] || "bg-slate-100 text-slate-600"}`}>{displayLabel(run.status)}</span></div>
                {previousNote && <div className="mt-4 rounded-2xl border border-amber-100 bg-amber-50/70 p-4"><div className="flex items-center gap-2 text-sm font-bold text-amber-800"><MessageSquareText size={16} /> Authority note</div><p className="mt-2 text-sm leading-6 text-amber-900">{previousNote}</p></div>}
                <div className="mt-5 flex flex-wrap items-center gap-3"><Link to={`/requests/${run._id}`} className="flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"><ExternalLink size={16} /> Track Workflow</Link>{actionable && active && <><button type="button" onClick={() => act(run._id, active.type === "processing" ? "PROCESS" : "APPROVE")} disabled={actingId === run._id} className="flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"><CheckCircle2 size={16} />{actingId === run._id ? "Saving..." : active.type === "processing" ? "Process" : "Approve"}</button>{active.type !== "processing" && <button type="button" onClick={() => act(run._id, "REJECT")} disabled={actingId === run._id} className="flex items-center gap-2 rounded-xl border border-rose-200 px-4 py-2 text-sm font-semibold text-rose-700 disabled:opacity-60"><XCircle size={16} />Reject</button>}</>}</div>
                {actionable && active && <div className="mt-4 rounded-2xl border border-slate-100 bg-slate-50 p-4"><label className="text-sm font-bold text-slate-700">Decision note <span className="font-normal text-slate-400">(required for rejection, optional otherwise)</span></label><textarea value={noteDrafts[run._id] || ""} onChange={(event) => setNoteDrafts((current) => ({ ...current, [run._id]: event.target.value }))} rows={2} maxLength={500} placeholder="Explain the decision, next step, missing information, or any message for the requester..." className="mt-2 w-full rounded-xl border border-slate-200 bg-white p-3 text-sm outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-50" /><p className="mt-1 text-right text-[11px] text-slate-400">{(noteDrafts[run._id] || "").length}/500</p></div>}
              </article>;
            })}
          </div>}
        </section>
      </div>
    </Page>
  );
}
