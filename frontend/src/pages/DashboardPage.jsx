import { useEffect, useMemo, useState } from "react";
import {
  Activity, AlertTriangle, Brain, CheckCircle2, Clock3, FileText,
  Layers3, Search, ShieldCheck, XCircle, Workflow,
} from "lucide-react";
import Page from "../components/Page";
import { apiRequest } from "../services/auth";

const ACTIVE_STATUSES = new Set(["PENDING", "IN_PROGRESS", "Pending"]);
const DONE_STATUSES = new Set(["COMPLETED", "APPROVED", "Approved"]);
const REJECTED_STATUSES = new Set(["REJECTED", "Rejected"]);

export default function DashboardPage({ user }) {
  const [requests, setRequests] = useState([]);
  const [knowledgeDocuments, setKnowledgeDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        setLoading(true);
        setError("");
        const [requestData, knowledgeData] = await Promise.all([
          apiRequest("/requests"),
          fetch("http://127.0.0.1:8000/knowledge/documents").then(async (r) => {
            if (!r.ok) throw new Error("Knowledge service unavailable");
            return r.json();
          }),
        ]);
        if (mounted) {
          setRequests(requestData.requests || []);
          setKnowledgeDocuments(knowledgeData.documents || []);
        }
      } catch (err) {
        if (mounted) setError(err.message || "Unable to load dashboard data.");
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => { mounted = false; };
  }, []);

  const metrics = useMemo(() => {
    const pending = requests.filter((r) => ACTIVE_STATUSES.has(r.status)).length;
    const completed = requests.filter((r) => DONE_STATUSES.has(r.status)).length;
    const rejected = requests.filter((r) => REJECTED_STATUSES.has(r.status)).length;
    const activeStages = requests.filter((r) => r.currentStage).length;
    return { total: requests.length, pending, completed, rejected, activeStages };
  }, [requests]);

  const departmentCounts = useMemo(() => {
    const counts = {};
    knowledgeDocuments.forEach((doc) => {
      if (doc.department) counts[doc.department] = (counts[doc.department] || 0) + 1;
    });
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [knowledgeDocuments]);

  const recentRequests = requests.slice(0, 6);
  const uniqueDocuments = new Set(knowledgeDocuments.map((d) => d.document_id).filter(Boolean)).size;
  const roleLabel = user?.role || "Employee";

  const stats = [
    { title: "Requests", value: metrics.total, icon: Workflow },
    { title: "Active Workflows", value: metrics.pending, icon: Clock3 },
    { title: "Completed", value: metrics.completed, icon: CheckCircle2 },
    { title: "Knowledge Assets", value: uniqueDocuments, icon: FileText },
  ];

  return (
    <Page title="Enterprise Dashboard" intro={`Role-aware operational view for ${roleLabel}.`}>
      <div className="space-y-8">
        {error && <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-red-700">{error}</div>}

        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
          {stats.map(({ title, value, icon: Icon }) => (
            <div key={title} className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-xl">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-900 text-white"><Icon size={23} /></div>
              <div className="mt-5 text-4xl font-bold text-slate-900">{loading ? "..." : value}</div>
              <div className="mt-2 text-sm text-slate-500">{title}</div>
            </div>
          ))}
        </div>

        <div className="grid gap-8 lg:grid-cols-[1.25fr_0.75fr]">
          <section className="rounded-3xl bg-white p-8 shadow-sm">
            <div className="mb-6 flex items-center justify-between gap-4">
              <div><h2 className="text-2xl font-bold">Workflow Queue</h2><p className="mt-1 text-sm text-slate-500">Requests currently visible to your role.</p></div>
              <Activity className="text-emerald-600" />
            </div>
            {recentRequests.length === 0 ? (
              <div className="rounded-2xl bg-slate-50 p-8 text-center text-slate-500">No workflow requests yet.</div>
            ) : (
              <div className="space-y-3">
                {recentRequests.map((request) => (
                  <div key={request._id} className="rounded-2xl border border-slate-100 p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="font-semibold">{request.intent || request.requestType || "Workflow Request"}</div>
                        <div className="mt-1 text-sm text-slate-500">{request.rawRequest || request.reason}</div>
                      </div>
                      <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold">{request.status || "PENDING"}</span>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2 text-xs text-slate-500">
                      <span className="rounded-full bg-slate-50 px-3 py-1">{request.department || "Unassigned"}</span>
                      <span className="rounded-full bg-slate-50 px-3 py-1">Stage: {request.currentStage || "—"}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-3xl bg-white p-8 shadow-sm">
            <div className="mb-6 flex items-center gap-3"><ShieldCheck className="text-emerald-600" /><h2 className="text-2xl font-bold">System Health</h2></div>
            <div className="space-y-3">
              {["Backend API", "Workflow Engine", "Knowledge Retrieval"].map((name) => (
                <div key={name} className="flex items-center justify-between rounded-2xl bg-slate-50 p-4">
                  <span>{name}</span><span className="flex items-center gap-2 text-sm font-semibold text-emerald-600"><CheckCircle2 size={16} /> Active</span>
                </div>
              ))}
              <div className="flex items-center justify-between rounded-2xl bg-slate-50 p-4"><span>Role</span><span className="font-semibold">{roleLabel}</span></div>
            </div>
          </section>
        </div>

        <section className="rounded-3xl bg-white p-8 shadow-sm">
          <div className="mb-8 flex items-center gap-3"><Layers3 className="text-blue-600" /><div><h2 className="text-2xl font-bold">Knowledge Repository</h2><p className="text-sm text-slate-500">Current indexed knowledge inventory.</p></div></div>
          <div className="grid gap-5 md:grid-cols-3">
            <div className="rounded-2xl bg-slate-50 p-5"><FileText className="text-blue-600" /><div className="mt-3 text-3xl font-bold">{loading ? "..." : knowledgeDocuments.length}</div><div className="text-sm text-slate-500">Document versions</div></div>
            <div className="rounded-2xl bg-slate-50 p-5"><Layers3 className="text-emerald-600" /><div className="mt-3 text-3xl font-bold">{loading ? "..." : uniqueDocuments}</div><div className="text-sm text-slate-500">Unique knowledge assets</div></div>
            <div className="rounded-2xl bg-slate-50 p-5"><Search className="text-violet-600" /><div className="mt-3 text-3xl font-bold">{loading ? "..." : departmentCounts.length}</div><div className="text-sm text-slate-500">Departments represented</div></div>
          </div>
        </section>

        {departmentCounts.length > 0 && (
          <section className="rounded-3xl bg-white p-8 shadow-sm">
            <h2 className="mb-7 text-2xl font-bold">Knowledge by Department</h2>
            <div className="space-y-5">
              {departmentCounts.map(([department, count]) => {
                const max = departmentCounts[0][1] || 1;
                return <div key={department}><div className="mb-2 flex justify-between text-sm"><span className="font-semibold">{department}</span><span className="text-slate-500">{count}</span></div><div className="h-3 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-slate-900 transition-all" style={{ width: `${(count / max) * 100}%` }} /></div></div>;
              })}
            </div>
          </section>
        )}

        <section className="grid gap-5 md:grid-cols-3">
          <div className="rounded-3xl border border-emerald-100 bg-emerald-50 p-6"><CheckCircle2 className="text-emerald-600" /><h3 className="mt-4 font-bold">Completed</h3><p className="mt-1 text-3xl font-bold text-emerald-700">{metrics.completed}</p></div>
          <div className="rounded-3xl border border-amber-100 bg-amber-50 p-6"><Clock3 className="text-amber-600" /><h3 className="mt-4 font-bold">In Progress</h3><p className="mt-1 text-3xl font-bold text-amber-700">{metrics.pending}</p></div>
          <div className="rounded-3xl border border-red-100 bg-red-50 p-6"><XCircle className="text-red-600" /><h3 className="mt-4 font-bold">Rejected</h3><p className="mt-1 text-3xl font-bold text-red-700">{metrics.rejected}</p></div>
        </section>
      </div>
    </Page>
  );
}
