import { useState } from "react";
import { Sparkles } from "lucide-react";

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
          "Unable to sign in. Start the backend and seed the demo users."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login-page">
      <section>
        <div className="brand">
          <span>K</span>
          KnowledgeOS
        </div>

        <div className="eyebrow">
          <Sparkles size={14} />
          Protected prototype access
        </div>

        <h1>
          Welcome to your enterprise knowledge workspace.
        </h1>

        <p>
          Authentication is handled by the KnowledgeOS API
          with hashed passwords and role permissions.
        </p>
      </section>

      <form className="login-card" onSubmit={submit}>
        <h2>Sign in to demo</h2>

        <label>
          Email
          <input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>

        <label>
          Password
          <input
            type="password"
            value={password}
            onChange={(e) =>
              setPassword(e.target.value)
            }
          />
        </label>

        {error && (
          <p className="login-error">{error}</p>
        )}

        <button className="button" disabled={busy}>
          {busy ? "Signing in…" : "Sign in"}
        </button>

        <div className="demo-users">
          {users.map((user) => (
            <button
              type="button"
              key={user.role}
              onClick={() => {
                setEmail(user.email);
                setPassword(user.password);
              }}
            >
              <b>{user.role}</b>

              <small>{user.email}</small>
            </button>
          ))}
        </div>
      </form>
    </div>
  );
}