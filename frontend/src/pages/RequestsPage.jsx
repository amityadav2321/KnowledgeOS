import { useEffect, useState } from "react";
import {
  CalendarDays,
  Laptop,
  Play,
  CheckCircle2,
  Clock3,
  XCircle,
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
      ? "Cannot reach the backend. Run `pnpm start` in the backend folder and keep that terminal open."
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
      setError("");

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

  return (
    <Page
      title="Workflow Automation"
      intro="Employees submit leave requests; managers approve or reject them through protected API permissions."
    >
      <div className="workflow-tabs">
        <button
          className={!device ? "chosen" : ""}
          onClick={() => setType("leave")}
        >
          <CalendarDays />
          Leave request
        </button>

        {user.role === "Employee" && (
          <button
            className={device ? "chosen" : ""}
            onClick={() => setType("device")}
          >
            <Laptop />
            Device request
          </button>
        )}
      </div>

      {user.role === "Employee" && (
        <div className="workflow-layout">
          <form className="request-form" onSubmit={submit}>
            <h2>
              {device ? "Device request" : "Leave request"}
            </h2>

            <p>
              Employee →{" "}
              {device
                ? "IT Department"
                : "Manager Review"}{" "}
              → Approved or rejected
            </p>

            <label>
              {device ? "Device type" : "Leave type"}

              <select name="requestType">
                <option>
                  {device ? "Laptop" : "Sick Leave"}
                </option>

                <option>
                  {device ? "Monitor" : "Casual Leave"}
                </option>
              </select>
            </label>

            <label>
              Reason

              <textarea name="reason" required />
            </label>

            <label>
              Priority

              <select name="priority">
                <option>Normal</option>
                <option>High</option>
              </select>
            </label>

            <button className="button">
              <Play size={15} />
              Submit protected request
            </button>
          </form>

          <aside className="request-path">
            <div className="eyebrow">
              Automation steps
            </div>

            {[
              "Request intake",
              device
                ? "Route to IT"
                : "Route to manager",
              "Rules validation",
              "Approve or reject",
            ].map((step, index) => (
              <div key={step}>
                <span>{index + 1}</span>

                <b>{step}</b>
              </div>
            ))}
          </aside>
        </div>
      )}

      {error && (
        <p className="login-error">{error}</p>
      )}

      <section className="automation-panel">
        <div className="eyebrow">
          {can(user, "approve")
            ? "Manager approval queue"
            : "My submitted requests"}
        </div>

        {runs.length === 0 ? (
          <p className="automation-empty">
            No requests found.
          </p>
        ) : (
          runs.map((request) => (
            <div
              className="automation-log"
              key={request._id}
            >
              <p>
                <CheckCircle2 size={15} />

                <span>{request.type} request</span>

                {request.reason}
              </p>

              <p>
                <Clock3 size={15} />

                <span>Employee</span>

                {request.employee?.name || user.name}
              </p>

              <p>
                <Clock3 size={15} />

                <span>Status</span>

                <b
                  className={
                    request.status === "Approved"
                      ? "approved"
                      : "pending"
                  }
                >
                  {request.status}
                </b>
              </p>

              {can(user, "approve") &&
                request.status ===
                  "Pending" && (
                  <p>
                    <span>Decision</span>

                    <button
                      className="button"
                      onClick={() =>
                        decide(
                          request._id,
                          "Approved"
                        )
                      }
                    >
                      Approve
                    </button>

                    <button
                      className="button secondary"
                      onClick={() =>
                        decide(
                          request._id,
                          "Rejected"
                        )
                      }
                    >
                      <XCircle size={14} />
                      Reject
                    </button>
                  </p>
                )}
            </div>
          ))
        )}
      </section>
    </Page>
  );
}