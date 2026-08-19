import { useState } from "react";
import {
  Sparkles,
  ShieldCheck,
  ArrowRight,
} from "lucide-react";

import { signIn, users } from "../services/auth";

export default function LoginPage({ onLogin }) {
  const [email, setEmail] = useState(users[0].email);

  const [password, setPassword] = useState(
    users[0].password
  );

  const [error, setError] = useState("");

  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();

    setBusy(true);

    setError("");

    try {
      const user = await signIn(email, password);

      onLogin(user);
    } catch (err) {
      setError(
        err.message ||
          "Unable to sign in."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-slate-50 px-6">
      <div className="absolute inset-0 bg-gradient-to-br from-emerald-50 via-white to-slate-100" />

      <div className="relative z-10 grid w-full max-w-6xl gap-12 lg:grid-cols-2">
        {/* Left Section */}

        <div className="flex flex-col justify-center">
          <div className="mb-6 flex items-center gap-3">
            <div className="rounded-2xl bg-emerald-600 p-3 text-white">
              K
            </div>

            <h1 className="text-3xl font-bold">
              KnowledgeOS
            </h1>
          </div>

          <div className="inline-flex w-fit items-center gap-2 rounded-full bg-emerald-100 px-4 py-2 text-sm font-semibold text-emerald-700">
            <Sparkles size={16} />

            AI Enterprise Platform
          </div>

          <h2 className="mt-8 text-5xl font-extrabold leading-tight">
            Enterprise knowledge,
            <span className="block text-emerald-600">
              powered by AI.
            </span>
          </h2>

          <p className="mt-6 max-w-lg text-lg text-slate-500">
            Search policies, retrieve documents,
            automate workflows, and get
            evidence-based answers from your
            organization's knowledge base.
          </p>

          <div className="mt-10 flex gap-6">
            <div className="rounded-2xl border bg-white p-5 shadow-sm">
              <ShieldCheck className="mb-3 text-emerald-600" />

              <h3 className="font-bold">
                Secure Authentication
              </h3>

              <p className="mt-2 text-sm text-slate-500">
                Role-based access control.
              </p>
            </div>

            <div className="rounded-2xl border bg-white p-5 shadow-sm">
              <Sparkles className="mb-3 text-emerald-600" />

              <h3 className="font-bold">
                AI Search
              </h3>

              <p className="mt-2 text-sm text-slate-500">
                Instant document retrieval.
              </p>
            </div>
          </div>
        </div>

        {/* Right Section */}

        <div className="rounded-3xl border border-slate-200 bg-white p-10 shadow-2xl backdrop-blur-xl">
          <h3 className="text-3xl font-bold">
            Sign In
          </h3>

          <p className="mt-2 text-slate-500">
            Access your KnowledgeOS workspace.
          </p>

          <form
            onSubmit={submit}
            className="mt-8 space-y-5"
          >
            <div>
              <label className="mb-2 block text-sm font-semibold">
                Email
              </label>

              <input
                value={email}
                onChange={(e) =>
                  setEmail(e.target.value)
                }
                className="w-full rounded-2xl border border-slate-200 px-5 py-4 outline-none focus:border-emerald-600"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">
                Password
              </label>

              <input
                type="password"
                value={password}
                onChange={(e) =>
                  setPassword(
                    e.target.value
                  )
                }
                className="w-full rounded-2xl border border-slate-200 px-5 py-4 outline-none focus:border-emerald-600"
              />
            </div>

            {error && (
              <div className="rounded-xl bg-red-50 p-4 text-sm text-red-600">
                {error}
              </div>
            )}

            <button
              disabled={busy}
              className="
                flex
                w-full
                items-center
                justify-center
                gap-2
                rounded-2xl
                bg-emerald-600
                py-4
                font-semibold
                text-white
                transition
                hover:scale-[1.02]
              "
            >
              {busy
                ? "Signing in..."
                : "Sign In"}

              {!busy && (
                <ArrowRight size={18} />
              )}
            </button>
          </form>

          <div className="mt-10">
            <p className="mb-4 text-sm font-semibold text-slate-500">
              Demo Accounts
            </p>

            <div className="space-y-3">
              {users.map((user) => (
                <button
                  key={user.role}
                  type="button"
                  onClick={() => {
                    setEmail(user.email);

                    setPassword(
                      user.password
                    );
                  }}
                  className="
                    flex
                    w-full
                    justify-between
                    rounded-2xl
                    border
                    border-slate-200
                    p-4
                    text-left
                    transition
                    hover:border-emerald-600
                    hover:bg-emerald-50
                  "
                >
                  <div>
                    <h4 className="font-semibold">
                      {user.role}
                    </h4>

                    <p className="text-sm text-slate-500">
                      {user.email}
                    </p>
                  </div>

                  <ArrowRight
                    size={18}
                    className="text-slate-400"
                  />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}