import {
  FileText,
  MessageSquare,
  Workflow,
  LayoutDashboard,
  LogOut,
  ShieldCheck,
} from "lucide-react";

import { Link, useLocation } from "react-router-dom";

import { can, signOut } from "../services/auth";

const links = [
  ["/", "home", "Home", LayoutDashboard],
  ["/documents", "documents", "Documents", FileText],
  ["/chat", "chat", "AI Assistant", MessageSquare],
  ["/requests", "requests", "Requests", Workflow],
  ["/dashboard", "dashboard", "Dashboard", LayoutDashboard],
];

export default function Header({ user, onLogout }) {
  const location = useLocation();

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between px-6">
        <Link
          to="/"
          className="flex items-center gap-3 text-xl font-extrabold text-slate-900"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-700 text-lg font-bold text-white shadow-md transition-transform duration-300 hover:scale-110">
            K
          </div>

          <span className="hidden sm:block">
            KnowledgeOS
          </span>
        </Link>

        <nav className="hidden items-center gap-2 md:flex">
          {links
            .filter(([, permission]) =>
              can(user, permission)
            )
            .map(
              ([href, , label, Icon]) => (
                <Link
                  key={href}
                  to={href}
                  className={`flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-all duration-300 ${
                    location.pathname === href
                      ? "bg-teal-50 text-teal-700"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  <Icon size={16} />

                  {label}
                </Link>
              )
            )}
        </nav>

        <div className="flex items-center gap-4">
          <div className="hidden items-center gap-3 rounded-2xl border border-slate-200 px-4 py-2 sm:flex">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-teal-100">
              <ShieldCheck
                size={18}
                className="text-teal-700"
              />
            </div>

            <div>
              <p className="text-sm font-bold text-slate-900">
                {user.name}
              </p>

              <p className="text-xs text-slate-500">
                {user.role}
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              signOut();
              onLogout();
            }}
            className="rounded-xl border border-slate-200 p-3 text-slate-500 transition-all duration-300 hover:border-red-200 hover:bg-red-50 hover:text-red-600"
          >
            <LogOut size={18} />
          </button>
        </div>
      </div>
    </header>
  );
}