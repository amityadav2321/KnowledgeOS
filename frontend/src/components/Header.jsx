import {
  FileText,
  MessageSquare,
  Workflow,
  LayoutDashboard,
  LogOut,
  ShieldCheck,
} from "lucide-react";

import { can, signOut } from "../services/auth";

const links = [
  ["/", "home", "Home", LayoutDashboard],
  ["/documents", "documents", "Documents", FileText],
  ["/chat", "chat", "AI Assistant", MessageSquare],
  ["/requests", "requests", "Requests", Workflow],
  ["/dashboard", "dashboard", "Dashboard", LayoutDashboard],
];

export default function Header({ user, onLogout }) {
  const path = location.pathname;

  return (
    <header>
      <a className="brand" href="/">
        <span>K</span>
        KnowledgeOS
      </a>

      <nav>
        {links
          .filter(([, permission]) => can(user, permission))
          .map(([href, , label, Icon]) => (
            <a
              key={href}
              href={href}
              className={path === href ? "active" : ""}
            >
              <Icon size={16} />
              {label}
            </a>
          ))}
      </nav>

      <div className="user-chip">
        <ShieldCheck size={15} />

        <div>
          <b>{user.name}</b>
          <small>{user.role}</small>
        </div>

        <button
          title="Sign out"
          onClick={() => {
            signOut();
            onLogout();
          }}
        >
          <LogOut size={16} />
        </button>
      </div>
    </header>
  );
}