import {
  FileText,
  Search,
  Workflow,
  ArrowRight,
  ShieldCheck,
  Sparkles,
  Brain,
  Bot,
} from "lucide-react";

import Page from "../components/Page";
import KnowledgeOSLogo from "../components/KnowledgeOSLogo";

export default function HomePage({ user }) {
  const capabilities = [
    {
      title: "Knowledge Intelligence",
      value: "Search",
      icon: FileText,
    },
    {
      title: "Grounded AI",
      value: "Evidence",
      icon: ShieldCheck,
    },
    {
      title: "Intelligent Workflows",
      value: "Route",
      icon: Brain,
    },
    {
      title: "Traceability",
      value: "Audit",
      icon: Workflow,
    },
  ];

  const features = [
    {
      icon: Bot,
      title: "AI Assistant",
      description:
        "Ask questions in natural language and receive evidence-based answers.",
    },
    {
      icon: Search,
      title: "Document Retrieval",
      description:
        "Search enterprise policies, procedures, and guidelines instantly.",
    },
    {
      icon: Sparkles,
      title: "Workflow Automation",
      description:
        "Submit employee requests and automate repetitive processes.",
    },
  ];

  return (
    <Page
      title="KnowledgeOS"
      intro="Understand knowledge. Start the right workflow."
    >
      <section className="py-12 text-center">
        <KnowledgeOSLogo className="justify-center" />
        <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-5 py-2 text-sm font-semibold text-emerald-700">
          <Sparkles size={16} />
          Enterprise Intelligence Platform
        </div>

        <h1 className="mt-8 text-5xl font-extrabold leading-tight lg:text-7xl">
          Your organization’s knowledge,
          <span className="block text-emerald-600">
            connected to intelligent workflows.
          </span>
        </h1>

        <p className="mx-auto mt-6 max-w-3xl text-lg text-slate-500">
          Ask questions. Understand policies. Start the right workflow automatically.
        </p>

        <div className="mt-10 flex flex-wrap justify-center gap-4">
          <a
            href="/chat"
            className="
              inline-flex
              items-center
              gap-2
              rounded-2xl
              bg-emerald-600
              px-7
              py-4
              font-semibold
              text-white
              transition-all
              hover:scale-105
            "
          >
            Ask KnowledgeOS

            <ArrowRight size={18} />
          </a>

          <a
            href="/documents"
            className="
              rounded-2xl
              border
              border-slate-200
              bg-white
              px-7
              py-4
              font-semibold
              transition-all
              hover:border-emerald-600
              hover:text-emerald-600
            "
          >
            Explore Workflows
          </a>
        </div>
      </section>

      <section className="mt-16 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {capabilities.map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              key={stat.title}
              className="
                rounded-3xl
                border
                border-slate-200
                bg-white
                p-8
                shadow-sm
                transition-all
                duration-300
                hover:-translate-y-2
                hover:shadow-xl
              "
            >
              <Icon className="h-10 w-10 text-emerald-600" />

              <h2 className="mt-6 text-xl font-bold">
                {stat.value}
              </h2>

              <p className="mt-2 text-sm text-slate-500">
                {stat.title}
              </p>
            </div>
          );
        })}
      </section>

      <section className="mt-20">
        <h2 className="mb-8 text-center text-4xl font-bold">
          Platform Features
        </h2>

        <div className="grid gap-6 md:grid-cols-3">
          {features.map((feature) => {
            const Icon = feature.icon;

            return (
              <div
                key={feature.title}
                className="
                  rounded-3xl
                  border
                  border-slate-200
                  bg-white
                  p-8
                  shadow-sm
                  transition-all
                  duration-300
                  hover:-translate-y-2
                  hover:shadow-xl
                "
              >
                <Icon className="h-12 w-12 text-emerald-600" />

                <h3 className="mt-6 text-2xl font-bold">
                  {feature.title}
                </h3>

                <p className="mt-4 text-slate-500">
                  {feature.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </Page>
  );
}
