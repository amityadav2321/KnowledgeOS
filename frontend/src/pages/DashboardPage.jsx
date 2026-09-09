import { useEffect, useMemo, useState } from "react";

import {
  FileText,
  Clock3,
  CheckCircle2,
  Brain,
  Activity,
  ArrowUpRight,
  Search,
  ShieldCheck,
  Layers3,
  AlertTriangle,
} from "lucide-react";

import Page from "../components/Page";

const AI_SERVICE_URL = "http://127.0.0.1:8000";

export default function DashboardPage() {
  const [knowledgeDocuments, setKnowledgeDocuments] = useState([]);
  const [knowledgeLoading, setKnowledgeLoading] = useState(true);
  const [knowledgeError, setKnowledgeError] = useState("");

  useEffect(() => {
    const fetchKnowledgeDocuments = async () => {
      try {
        setKnowledgeLoading(true);
        setKnowledgeError("");

        const response = await fetch(`${AI_SERVICE_URL}/knowledge/documents`);

        if (!response.ok) {
          throw new Error("Failed to fetch knowledge documents");
        }

        const data = await response.json();

        setKnowledgeDocuments(data.documents || []);
      } catch (error) {
        console.error("Knowledge dashboard API error:", error);

        setKnowledgeError("Unable to load Knowledge Repository statistics.");
      } finally {
        setKnowledgeLoading(false);
      }
    };

    fetchKnowledgeDocuments();
  }, []);

  /* --------------------------------
     Knowledge Repository Analytics
  -------------------------------- */

  const uniqueDocumentIds = useMemo(() => {
    return new Set(
      knowledgeDocuments
        .map((document) => document.document_id)
        .filter(Boolean),
    ).size;
  }, [knowledgeDocuments]);

  const documentsRequiringReview = useMemo(() => {
    const groups = {};

    knowledgeDocuments.forEach((document) => {
      if (!groups[document.document_id]) {
        groups[document.document_id] = [];
      }

      groups[document.document_id].push(document);
    });

    return Object.values(groups).filter((versions) => {
      const activeVersions = versions.filter(
        (document) => document.status?.toLowerCase() === "active",
      );

      return activeVersions.length > 1;
    }).length;
  }, [knowledgeDocuments]);

  const groups = useMemo(() => {
    const departmentCounts = {};

    knowledgeDocuments.forEach((document) => {
      const department = document.department;

      if (!department) {
        return;
      }

      departmentCounts[department] = (departmentCounts[department] || 0) + 1;
    });

    return Object.entries(departmentCounts).sort(
      ([departmentA], [departmentB]) => departmentA.localeCompare(departmentB),
    );
  }, [knowledgeDocuments]);

  /* --------------------------------
     Existing Dashboard Statistics
  -------------------------------- */

  const stats = [
    {
      title: "Knowledge Documents",
      value: knowledgeLoading ? "..." : knowledgeDocuments.length,
      icon: FileText,
      gradient: "from-cyan-500 to-blue-600",
    },
    {
      title: "Pending Requests",
      value: 4,
      icon: Clock3,
      gradient: "from-amber-500 to-orange-600",
    },
    {
      title: "Completed Tasks",
      value: 12,
      icon: CheckCircle2,
      gradient: "from-emerald-500 to-green-600",
    },
    {
      title: "AI Accuracy",
      value: "98%",
      icon: Brain,
      gradient: "from-violet-500 to-purple-600",
    },
  ];

  const recentActivities = [
    "VPN policy updated",
    "Leave request approved",
    "Security policy reviewed",
    "Employee handbook uploaded",
    "Finance policy modified",
  ];

  return (
    <Page
      title="Enterprise Dashboard"
      intro="Monitor documents, AI performance, workflows, and enterprise activity in one place."
    >
      <div className="space-y-8">
        {/* Statistics */}

        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => {
            const Icon = stat.icon;

            return (
              <div
                key={stat.title}
                className="
                  group
                  relative
                  overflow-hidden
                  rounded-3xl
                  border
                  border-white/30
                  bg-white/80
                  p-6
                  shadow-lg
                  backdrop-blur-xl
                  transition-all
                  duration-500
                  hover:-translate-y-3
                  hover:shadow-2xl
                "
              >
                <div
                  className={`
                    absolute
                    inset-0
                    bg-gradient-to-br
                    ${stat.gradient}
                    opacity-0
                    transition
                    duration-500
                    group-hover:opacity-10
                  `}
                />

                <div className="relative flex items-center justify-between">
                  <div
                    className={`
                      rounded-2xl
                      bg-gradient-to-br
                      ${stat.gradient}
                      p-4
                      text-white
                    `}
                  >
                    <Icon size={28} />
                  </div>

                  <ArrowUpRight className="text-slate-400" />
                </div>

                <h3 className="mt-6 text-4xl font-bold text-slate-900">
                  {stat.value}
                </h3>

                <p className="mt-2 text-sm text-slate-500">{stat.title}</p>
              </div>
            );
          })}
        </div>

        {/* Knowledge Repository Intelligence */}

        <div className="rounded-3xl bg-white/80 p-8 shadow-lg backdrop-blur-xl">
          <div className="mb-8 flex items-center gap-3">
            <Layers3 className="text-emerald-600" />

            <div>
              <h2 className="text-2xl font-bold text-slate-900">
                Knowledge Repository Intelligence
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Real-time statistics from the KnowledgeOS AI service.
              </p>
            </div>
          </div>

          {knowledgeError ? (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-red-600">
              {knowledgeError}
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-3">
              {/* Total Documents */}

              <div className="rounded-2xl border border-slate-100 bg-slate-50 p-5">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-slate-500">
                    Total Documents
                  </span>

                  <FileText className="text-emerald-600" />
                </div>

                <p className="mt-4 text-3xl font-bold text-slate-900">
                  {knowledgeLoading ? "..." : knowledgeDocuments.length}
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  PDF knowledge assets
                </p>
              </div>

              {/* Unique Document IDs */}

              <div className="rounded-2xl border border-slate-100 bg-slate-50 p-5">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-slate-500">
                    Knowledge Assets
                  </span>

                  <Layers3 className="text-blue-600" />
                </div>

                <p className="mt-4 text-3xl font-bold text-slate-900">
                  {knowledgeLoading ? "..." : uniqueDocumentIds}
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  Unique document IDs
                </p>
              </div>

              {/* Review Required */}

              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-amber-700">
                    Review Required
                  </span>

                  <AlertTriangle className="text-amber-600" />
                </div>

                <p className="mt-4 text-3xl font-bold text-amber-700">
                  {knowledgeLoading ? "..." : documentsRequiringReview}
                </p>

                <p className="mt-1 text-xs text-amber-600">
                  Multiple active versions
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Department Analytics */}

        <div className="rounded-3xl bg-white/80 p-8 shadow-lg backdrop-blur-xl">
          <h2 className="mb-8 text-2xl font-bold text-slate-900">
            Department Analytics
          </h2>

          <div className="space-y-8">
            {groups.map(([name, count]) => (
              <div key={name}>
                <div className="mb-3 flex justify-between">
                  <span className="font-semibold text-slate-700">{name}</span>

                  <span className="text-slate-500">{count} documents</span>
                </div>

                <div className="h-4 rounded-full bg-slate-100">
                  <div
                    className="
                      h-full
                      rounded-full
                      bg-gradient-to-r
                      from-cyan-500
                      via-blue-500
                      to-emerald-500
                      transition-all
                      duration-1000
                    "
                    style={{
                      width: `${
                        knowledgeDocuments.length
                          ? (count /
                              Math.max(
                                ...groups.map(([, value]) => value),
                                1,
                              )) *
                            100
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Analytics */}

        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-3xl bg-white/80 p-8 shadow-lg backdrop-blur-xl">
            <div className="mb-6 flex items-center gap-3">
              <ShieldCheck className="text-emerald-600" />

              <h2 className="text-2xl font-bold">AI System Status</h2>
            </div>

            <div className="space-y-5">
              <div className="flex justify-between rounded-xl bg-slate-50 p-4">
                <span>Search Engine</span>

                <span className="font-semibold text-emerald-600">
                  Operational
                </span>
              </div>

              <div className="flex justify-between rounded-xl bg-slate-50 p-4">
                <span>Knowledge Retrieval</span>

                <span className="font-semibold text-emerald-600">Active</span>
              </div>

              <div className="flex justify-between rounded-xl bg-slate-50 p-4">
                <span>Workflow Automation</span>

                <span className="font-semibold text-emerald-600">Running</span>
              </div>
            </div>
          </div>

          <div className="rounded-3xl bg-white/80 p-8 shadow-lg backdrop-blur-xl">
            <div className="mb-6 flex items-center gap-3">
              <Search className="text-blue-600" />

              <h2 className="text-2xl font-bold">Knowledge Usage</h2>
            </div>

            <div className="space-y-5">
              <div className="flex justify-between rounded-xl bg-slate-50 p-4">
                <span>Daily Searches</span>

                <span className="font-bold">1,245</span>
              </div>

              <div className="flex justify-between rounded-xl bg-slate-50 p-4">
                <span>AI Responses</span>

                <span className="font-bold">4,812</span>
              </div>

              <div className="flex justify-between rounded-xl bg-slate-50 p-4">
                <span>Automation Runs</span>

                <span className="font-bold">684</span>
              </div>
            </div>
          </div>
        </div>

        {/* Recent Activity */}

        <div className="rounded-3xl bg-white/80 p-8 shadow-lg backdrop-blur-xl">
          <div className="mb-8 flex items-center gap-3">
            <Activity className="text-violet-600" />

            <h2 className="text-2xl font-bold">Recent Activity</h2>
          </div>

          <div className="space-y-4">
            {recentActivities.map((activity) => (
              <div
                key={activity}
                className="
                  flex
                  items-center
                  gap-4
                  rounded-2xl
                  border
                  border-slate-100
                  bg-slate-50
                  p-5
                  transition-all
                  duration-300
                  hover:-translate-y-1
                  hover:shadow-lg
                "
              >
                <div className="rounded-full bg-emerald-100 p-2">
                  <CheckCircle2 className="text-emerald-600" />
                </div>

                <span className="font-medium text-slate-700">{activity}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Page>
  );
}
