import { useEffect, useState } from "react";
import { CheckCircle2, Clock3, ExternalLink, Send, XCircle, Zap } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import Page from "../components/Page";
import { apiRequest, can } from "../services/auth";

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
  if (stage.role === "Reporting Manager") return user.role === "Reporting Manager";
  if (stage.role === "Department Processor") {
    return user.role === "Department Processor" && user.department === stage.department;
  }
  if (stage.role === "Department Head") {
    return user.role === "Department Head" && (!stage.department || user.department === stage.department);
  }
  if (stage.role === "HR Administrator") {
    return user.role === "HR Administrator" && user.department === "HR";
  }
  return false;
}

export default function RequestsPage({ user }) {
  const [searchParams] = useSearchParams();
  const [request, setRequest] = useState("");
  const [preview, setPreview] = useState(null);
  const [runs, setRuns] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const errorMessage = (err) => (
    err.message === "Failed to fetch" ? "Backend is unavailable." : err.message
  );

  useEffect(() => {
    const text = searchParams.get("text");
    if (text) setRequest(text);
  }, [searchParams]);

  async function load() {
    try {
      setError("");
      const data = await apiRequest("/requests");
      setRuns(data.requests || []);
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function analyze(event) {
    event.preventDefault();
    if (request.trim().length < 3) return;

    try {
      setLoading(true);
      setError("");
      const data = await apiRequest("/requests/analyze", {
        method: "POST",
        body: JSON.stringify({ request: request.trim(), top_k: 5 }),
      });
      setPreview(data);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  async function submit() {
    if (!request.trim()) return;

    try {
      setSubmitting(true);
      setError("");
      await apiRequest("/requests", {
        method: "POST",
        body: JSON.stringify({ request: request.trim(), top_k: 5 }),
      });
      setRequest("");
      setPreview(null);
      await load();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  async function act(id, action) {
    try {
      setError("");
      await apiRequest(`/requests/${id}/action`, {
        method: "POST",
        body: JSON.stringify({ action }),
      });
      await load();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  const counts = [
    ["Total", runs.length],
    ["In Progress", runs.filter((item) => item.status === "IN_PROGRESS").length],
    ["Completed", runs.filter((item) => ["COMPLETED", "APPROVED"].includes(item.status)).length],
    ["Rejected", runs.filter((item) => item.status === "REJECTED").length],
  ];

  return (
    <Page
      title="Request Center"
      intro="Describe what you need in natural language. KnowledgeOS understands, grounds, routes, and tracks the request."
    >
      <div className="space-y-8">
        <div className="grid gap-5 md:grid-cols-4">
          {counts.map(([label, value]) => (
            <div key={label} className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100">
                <Clock3 size={20} />
              </div>
              <div className="text-3xl font-bold">{value}</div>
              <div className="mt-1 text-sm text-slate-500">{label}</div>
            </div>
          ))}
        </div>

        {user.role === "Employee" && (
          <section className="rounded-3xl border border-slate-200 bg-white p-7 shadow-xl">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
                <Zap size={21} />
              </div>
              <div>
                <h2 className="text-2xl font-bold">What do you need?</h2>
                <p className="text-sm text-slate-500">
                  Example: “I want to purchase a laptop for ₹80,000”
                </p>
              </div>
            </div>

            <form onSubmit={analyze} className="mt-6">
              <textarea
                value={request}
                onChange={(event) => setRequest(event.target.value)}
                rows={4}
                required
                placeholder="Describe your request..."
                className="w-full rounded-2xl border border-slate-200 p-4 outline-none focus:border-emerald-600"
              />

              <div className="mt-4 flex flex-wrap gap-3">
                <button
                  type="submit"
                  disabled={loading}
                  className="flex items-center gap-2 rounded-2xl bg-slate-900 px-6 py-3 font-semibold text-white disabled:opacity-60"
                >
                  <Zap size={17} />
                  {loading ? "Analyzing..." : "Analyze Request"}
                </button>

                {preview?.workflow && (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={submit}
                    className="flex items-center gap-2 rounded-2xl bg-emerald-600 px-6 py-3 font-semibold text-white disabled:opacity-60"
                  >
                    <Send size={17} />
                    {submitting ? "Submitting..." : "Create Workflow"}
                  </button>
                )}
              </div>
            </form>

            {preview && (
              <div className="mt-7 grid gap-5 lg:grid-cols-2">
                <div className="rounded-2xl bg-slate-50 p-5">
                  <h3 className="font-bold">AI Understanding</h3>
                  <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                    <div>
                      <span className="text-slate-500">Intent</span>
                      <div className="font-semibold">{preview.analysis?.intent || "—"}</div>
                    </div>
                    <div>
                      <span className="text-slate-500">Department</span>
                      <div className="font-semibold">{preview.analysis?.department || "—"}</div>
                    </div>
                    <div>
                      <span className="text-slate-500">Priority</span>
                      <div className="font-semibold">{preview.analysis?.priority || "—"}</div>
                    </div>
                    <div>
                      <span className="text-slate-500">Confidence</span>
                      <div className="font-semibold">
                        {Math.round((preview.analysis?.confidence || 0) * 100)}%
                      </div>
                    </div>
                  </div>
                  <p className="mt-4 text-sm text-slate-600">
                    {preview.analysis?.explanation || "No explanation returned."}
                  </p>
                </div>

                <div className="rounded-2xl bg-emerald-50 p-5">
                  <h3 className="font-bold">
                    {preview.workflow ? "Workflow Route" : "Knowledge Query"}
                  </h3>

                  {preview.workflow ? (
                    <>
                      <p className="mt-1 text-sm text-slate-600">
                        {preview.workflow.policyReason || "Route selected by the workflow policy engine."}
                      </p>
                      <div className="mt-4 space-y-2">
                        {(preview.workflow.stages || []).map((stage, index) => (
                          <div key={stage.key || index} className="rounded-xl bg-white p-3 text-sm">
                            <span className="font-semibold">
                              {index + 1}. {stage.key || "Stage"}
                            </span>
                            <span className="ml-2 text-slate-500">
                              {stage.role || "Role"} · {stage.department || "Organization"}
                            </span>
                          </div>
                        ))}
                      </div>
                    </>
                  ) : (
                    <p className="mt-2 text-sm text-slate-600">
                      No workflow will be created for a knowledge-only question.
                    </p>
                  )}
                </div>
              </div>
            )}
          </section>
        )}

        {error && <div className="rounded-2xl bg-red-50 p-4 text-red-700">{error}</div>}

        <section className="rounded-3xl border border-slate-200 bg-white p-7 shadow-xl">
          <div className="mb-6">
            <h2 className="text-2xl font-bold">
              {can(user, "approve") ? "Workflow Queue" : "My Requests"}
            </h2>
            <p className="text-sm text-slate-500">
              Open any request to inspect its full timeline and audit history.
            </p>
          </div>

          {runs.length === 0 ? (
            <div className="rounded-2xl bg-slate-50 p-10 text-center text-slate-500">
              No requests found.
            </div>
          ) : (
            <div className="space-y-4">
              {runs.map((run) => {
                const active = run.stages?.find((stage) => stage.status === "ACTIVE");
                const actionable = can(user, "approve") && canActOnStage(user, active);

                return (
                  <article key={run._id} className="rounded-2xl border border-slate-200 p-5">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-bold">
                            {run.intent || run.requestType || "Request"}
                          </h3>
                          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs">
                            {run.department || "—"}
                          </span>
                        </div>
                        <p className="mt-2 text-slate-600">
                          {run.rawRequest || run.reason || "—"}
                        </p>
                        <p className="mt-3 text-xs text-slate-500">
                          Current stage: <b>{active?.key || run.currentStage || "—"}</b>
                          {active ? ` · ${active.role}` : ""}
                        </p>
                      </div>

                      <span
                        className={`rounded-full px-4 py-2 text-xs font-bold ${
                          statusClass[run.status] || "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {run.status}
                      </span>
                    </div>

                    <div className="mt-5 flex flex-wrap items-center gap-3">
                      <Link
                        to={`/requests/${run._id}`}
                        className="flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <ExternalLink size={16} />
                        Track Workflow
                      </Link>

                      {actionable && active && (
                        <>
                          <button
                            type="button"
                            onClick={() => act(run._id, active.type === "processing" ? "PROCESS" : "APPROVE")}
                            className="flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white"
                          >
                            <CheckCircle2 size={16} />
                            {active.type === "processing" ? "Process" : "Approve"}
                          </button>

                          {active.type !== "processing" && (
                            <button
                              type="button"
                              onClick={() => act(run._id, "REJECT")}
                              className="flex items-center gap-2 rounded-xl border border-rose-200 px-4 py-2 text-sm font-semibold text-rose-700"
                            >
                              <XCircle size={16} />
                              Reject
                            </button>
                          )}
                        </>
                      )}

                      {can(user, "approve") && active && !actionable && (
                        <span className="rounded-xl bg-slate-50 px-4 py-2 text-sm text-slate-500">
                          Waiting for {active.role}
                        </span>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </Page>
  );
}
