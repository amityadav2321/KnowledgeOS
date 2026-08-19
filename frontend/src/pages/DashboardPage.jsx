import { FileText, Clock3, CheckCircle2 } from "lucide-react";

import Page from "../components/Page";
import { documents } from "../data/documents";

export default function DashboardPage() {
  const groups = [
    "HR",
    "IT",
    "Finance",
    "Administration",
    "Security",
  ].map((department) => [
    department,
    documents.filter(
      (document) => document.department === department
    ).length,
  ]);

  return (
    <Page
      title="Dashboard"
      intro="A role-restricted overview for managers and administrators."
    >
      <div className="stats dashboard-stats">
        <div className="stat">
          <FileText />

          <div>
            <b>23</b>
            <small>Total documents</small>
          </div>
        </div>

        <div className="stat">
          <Clock3 />

          <div>
            <b>4</b>
            <small>Pending requests</small>
          </div>
        </div>

        <div className="stat">
          <CheckCircle2 />

          <div>
            <b>12</b>
            <small>Completed requests</small>
          </div>
        </div>
      </div>

      <section className="panel">
        <h2>Documents by department</h2>

        {groups.map(([name, count]) => (
          <div className="bar" key={name}>
            <span>{name}</span>

            <div>
              <i
                style={{
                  width: `${(count / 12) * 100}%`,
                }}
              />
            </div>

            <b>{count}</b>
          </div>
        ))}
      </section>
    </Page>
  );
}