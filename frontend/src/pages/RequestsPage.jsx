import { useEffect, useState } from "react";

import {
  CalendarDays,
  Laptop,
  Play,
  CheckCircle2,
  Clock3,
  XCircle,
  ArrowRight,
  Activity,
  ClipboardList,
  Timer,
} from "lucide-react";

import Page from "../components/Page";
import { can, apiRequest } from "../services/auth";

export default function RequestsPage({ user }) {
  const [type, setType] = useState("leave");
  const [runs, setRuns] = useState([]);
  const [error, setError] = useState("");

  const device = type === "device";

  const message = (err) =>
    err.message === "Failed to fetch"
      ? "Backend is unavailable."
      : err.message;

  async function load() {
    try {
      setError("");

      const requests = await apiRequest("/requests");

      setRuns(requests);
    } catch (err) {
      setError(message(err));
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function submit(e) {
    e.preventDefault();

    const form = e.currentTarget;

    const data = new FormData(form);

    try {
      setError("");

      await apiRequest("/requests", {
        method: "POST",
        body: JSON.stringify({
          type,
          requestType: data.get("requestType"),
          reason: data.get("reason"),
          priority: data.get("priority"),
        }),
      });

      form.reset();

      load();
    } catch (err) {
      setError(message(err));
    }
  }

  async function decide(id, status) {
    try {
      await apiRequest(`/requests/${id}/decision`, {
        method: "PATCH",
        body: JSON.stringify({
          status,
        }),
      });

      load();
    } catch (err) {
      setError(message(err));
    }
  }

  const pending = runs.filter(
    (request) => request.status === "Pending"
  ).length;

  const approved = runs.filter(
    (request) => request.status === "Approved"
  ).length;

  const rejected = runs.filter(
    (request) => request.status === "Rejected"
  ).length;

  return (
    <Page
      title="Workflow Automation"
      intro="Create, monitor, and automate enterprise workflows with role-based approvals."
    >
      <div className="space-y-8">
        {/* Statistics */}

        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
          {[
            {
              title: "Total Requests",
              value: runs.length,
              icon: ClipboardList,
              gradient: "from-cyan-500 to-blue-600",
            },
            {
              title: "Pending",
              value: pending,
              icon: Timer,
              gradient: "from-amber-500 to-orange-600",
            },
            {
              title: "Approved",
              value: approved,
              icon: CheckCircle2,
              gradient: "from-emerald-500 to-green-600",
            },
            {
              title: "Rejected",
              value: rejected,
              icon: XCircle,
              gradient: "from-rose-500 to-red-600",
            },
          ].map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.title}
                className="
                  group
                  overflow-hidden
                  rounded-3xl
                  border
                  border-slate-200
                  bg-white
                  p-6
                  shadow-sm
                  transition-all
                  duration-500
                  hover:-translate-y-2
                  hover:shadow-2xl
                "
              >
                <div
                  className={`
                    flex
                    h-14
                    w-14
                    items-center
                    justify-center
                    rounded-2xl
                    bg-gradient-to-br
                    ${item.gradient}
                    text-white
                  `}
                >
                  <Icon size={26} />
                </div>

                <h3 className="mt-6 text-4xl font-bold">
                  {item.value}
                </h3>

                <p className="mt-2 text-slate-500">
                  {item.title}
                </p>
              </div>
            );
          })}
        </div>

        {/* Request Type */}

        <div className="flex flex-wrap gap-4">
          <button
            onClick={() => setType("leave")}
            className={`flex items-center gap-3 rounded-full px-6 py-3 font-semibold transition-all duration-300 ${
              !device
                ? "bg-emerald-600 text-white shadow-lg"
                : "border border-slate-200 bg-white hover:border-emerald-600"
            }`}
          >
            <CalendarDays size={18} />
            Leave Request
          </button>

          {user.role === "Employee" && (
            <button
              onClick={() => setType("device")}
              className={`flex items-center gap-3 rounded-full px-6 py-3 font-semibold transition-all duration-300 ${
                device
                  ? "bg-emerald-600 text-white shadow-lg"
                  : "border border-slate-200 bg-white hover:border-emerald-600"
              }`}
            >
              <Laptop size={18} />
              Device Request
            </button>
          )}
        </div>

        {/* Form + Timeline */}

        {user.role === "Employee" && (
          <div className="grid gap-8 lg:grid-cols-[1.5fr_0.8fr]">
            {/* Form */}

            <form
              onSubmit={submit}
              className="
                rounded-3xl
                border
                border-slate-200
                bg-white
                p-8
                shadow-xl
              "
            >
              <h2 className="text-3xl font-bold">
                {device
                  ? "Device Request"
                  : "Leave Request"}
              </h2>

              <p className="mt-2 text-slate-500">
                Submit your request to the workflow
                automation engine.
              </p>

              <div className="mt-8 space-y-6">
                <div>
                  <label className="mb-2 block font-semibold">
                    {device
                      ? "Device Type"
                      : "Leave Type"}
                  </label>

                  <select
                    name="requestType"
                    className="
                      w-full
                      rounded-2xl
                      border
                      border-slate-200
                      p-4
                      outline-none
                      focus:border-emerald-600
                    "
                  >
                    <option>
                      {device
                        ? "Laptop"
                        : "Sick Leave"}
                    </option>

                    <option>
                      {device
                        ? "Monitor"
                        : "Casual Leave"}
                    </option>
                  </select>
                </div>

                <div>
                  <label className="mb-2 block font-semibold">
                    Reason
                  </label>

                  <textarea
                    name="reason"
                    required
                    rows="5"
                    className="
                      w-full
                      rounded-2xl
                      border
                      border-slate-200
                      p-4
                      outline-none
                      focus:border-emerald-600
                    "
                  />
                </div>

                <div>
                  <label className="mb-2 block font-semibold">
                    Priority
                  </label>

                  <select
                    name="priority"
                    className="
                      w-full
                      rounded-2xl
                      border
                      border-slate-200
                      p-4
                      outline-none
                      focus:border-emerald-600
                    "
                  >
                    <option>Normal</option>

                    <option>High</option>
                  </select>
                </div>

                <button
                  className="
                    flex
                    items-center
                    gap-3
                    rounded-2xl
                    bg-emerald-600
                    px-8
                    py-4
                    font-semibold
                    text-white
                    transition-all
                    duration-300
                    hover:scale-105
                  "
                >
                  <Play size={18} />
                  Submit Request
                </button>
              </div>
            </form>

            {/* Timeline */}

            <div className="rounded-3xl bg-white p-8 shadow-xl">
              <div className="mb-8 flex items-center gap-3">
                <Activity className="text-emerald-600" />

                <h3 className="text-2xl font-bold">
                  Workflow Timeline
                </h3>
              </div>

              {[
                "Request Created",
                device
                  ? "Route to IT Department"
                  : "Manager Review",
                "Rules Validation",
                "Approval Decision",
              ].map((step, index) => (
                <div
                  key={step}
                  className="mb-8 flex items-center gap-4"
                >
                  <div
                    className="
                      flex
                      h-12
                      w-12
                      items-center
                      justify-center
                      rounded-full
                      bg-emerald-100
                      font-bold
                      text-emerald-700
                    "
                  >
                    {index + 1}
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="font-medium">
                      {step}
                    </span>

                    {index !== 3 && (
                      <ArrowRight size={16} />
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Error */}

        {error && (
          <div className="rounded-2xl bg-red-50 p-4 text-red-600">
            {error}
          </div>
        )}

        {/* Requests */}

        <div className="rounded-3xl bg-white p-8 shadow-xl">
          <h2 className="mb-8 text-3xl font-bold">
            {can(user, "approve")
              ? "Approval Queue"
              : "My Requests"}
          </h2>

          {runs.length === 0 ? (
            <div className="rounded-2xl bg-slate-50 p-10 text-center text-slate-500">
              No requests found.
            </div>
          ) : (
            <div className="space-y-5">
              {runs.map((request) => (
                <div
                  key={request._id}
                  className="
                    rounded-3xl
                    border
                    border-slate-200
                    p-6
                    transition-all
                    duration-300
                    hover:-translate-y-1
                    hover:shadow-lg
                  "
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <h3 className="text-xl font-bold capitalize">
                        {request.type} Request
                      </h3>

                      <p className="mt-3 text-slate-500">
                        {request.reason}
                      </p>

                      <div className="mt-4 flex flex-wrap gap-3">
                        <span className="rounded-full bg-slate-100 px-4 py-2 text-sm">
                          {request.employee?.name ||
                            user.name}
                        </span>

                        <span className="rounded-full bg-slate-100 px-4 py-2 text-sm">
                          {request.priority ||
                            "Normal"}
                        </span>
                      </div>
                    </div>

                    <span
                      className={`rounded-full px-5 py-2 text-sm font-semibold ${
                        request.status === "Approved"
                          ? "bg-green-100 text-green-700"
                          : request.status ===
                            "Rejected"
                          ? "bg-red-100 text-red-700"
                          : "bg-yellow-100 text-yellow-700"
                      }`}
                    >
                      {request.status}
                    </span>
                  </div>

                  {can(user, "approve") &&
                    request.status ===
                      "Pending" && (
                      <div className="mt-6 flex gap-4">
                        <button
                          onClick={() =>
                            decide(
                              request._id,
                              "Approved"
                            )
                          }
                          className="
                            flex
                            items-center
                            gap-2
                            rounded-2xl
                            bg-green-600
                            px-6
                            py-3
                            text-white
                          "
                        >
                          <CheckCircle2 size={16} />
                          Approve
                        </button>

                        <button
                          onClick={() =>
                            decide(
                              request._id,
                              "Rejected"
                            )
                          }
                          className="
                            flex
                            items-center
                            gap-2
                            rounded-2xl
                            border
                            border-red-300
                            px-6
                            py-3
                            text-red-600
                          "
                        >
                          <XCircle size={16} />
                          Reject
                        </button>
                      </div>
                    )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Page>
  );
}