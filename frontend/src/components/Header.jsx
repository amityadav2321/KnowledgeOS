import { FileText, LayoutDashboard, LogOut, MessageSquare, Workflow } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { can, signOut } from "../services/auth";
import KnowledgeOSLogo from "./KnowledgeOSLogo";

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
    <header className="kos-header sticky top-0 z-50">
      <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link to="/" className="shrink-0 transition-transform hover:scale-[1.02]">
          <KnowledgeOSLogo />
        </Link>

        <nav className="hidden items-center gap-1.5 md:flex">
          {links.filter(([, permission]) => can(user, permission)).map(([href, , label, Icon]) => {
            const active = href === "/" ? location.pathname === "/" : location.pathname.startsWith(href);
            return (
              <Link key={href} to={href} className={`kos-nav-link ${active ? "is-active" : ""}`}>
                <Icon size={15} />
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <div className="hidden max-w-[230px] items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.045] px-3 py-2 sm:flex">
            <div className="kos-avatar">{(user?.name || "U").slice(0, 1).toUpperCase()}</div>
            <div className="min-w-0">
              <p className="truncate text-xs font-extrabold text-slate-100">{user?.name}</p>
              <p className="truncate text-[10px] font-medium text-slate-400">{user?.role}{user?.department ? ` · ${user.department}` : ""}</p>
            </div>
          </div>
          <button type="button" onClick={() => { signOut(); onLogout(); }} className="kos-icon-button" aria-label="Sign out">
            <LogOut size={17} />
          </button>
        </div>
      </div>
    </header>
  );
}
