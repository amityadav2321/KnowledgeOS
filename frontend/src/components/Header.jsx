import { useState } from "react";
import { FileText, LayoutDashboard, LogOut, Menu, MessageSquare, Workflow, X } from "lucide-react";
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
  const [open, setOpen] = useState(false);
  const visibleLinks = links.filter(([, permission]) => can(user, permission));
  const logout = () => { signOut(); onLogout(); setOpen(false); };

  return (
    <header className="kos-header sticky top-0 z-50">
      <div className="mx-auto flex min-h-[68px] max-w-7xl items-center justify-between gap-3 px-3 sm:px-6">
        <Link to="/" onClick={() => setOpen(false)} className="shrink-0 transition-transform hover:scale-[1.02]"><KnowledgeOSLogo /></Link>

        <nav className="hidden items-center gap-1 md:flex">
          {visibleLinks.map(([href, , label, Icon]) => {
            const active = href === "/" ? location.pathname === "/" : location.pathname.startsWith(href);
            return <Link key={href} to={href} className={`kos-nav-link ${active ? "is-active" : ""}`}><Icon size={15} />{label}</Link>;
          })}
        </nav>

        <div className="flex items-center gap-2">
          <div className="hidden max-w-[230px] items-center gap-3 rounded-2xl border border-slate-200 bg-white/80 px-3 py-2 shadow-sm sm:flex">
            <div className="kos-avatar">{(user?.name || "U").slice(0, 1).toUpperCase()}</div>
            <div className="min-w-0"><p className="truncate text-xs font-extrabold text-slate-900">{user?.name}</p><p className="truncate text-[10px] font-medium text-slate-500">{user?.role}{user?.department ? ` · ${user.department}` : ""}</p></div>
          </div>
          <button type="button" onClick={() => setOpen((value) => !value)} className="kos-icon-button md:hidden" aria-label={open ? "Close navigation" : "Open navigation"} aria-expanded={open}>
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
          <button type="button" onClick={logout} className="kos-icon-button" aria-label="Sign out"><LogOut size={17} /></button>
        </div>
      </div>

      {open && (
        <div className="border-t border-slate-200 bg-white/95 px-3 pb-3 shadow-lg backdrop-blur-xl md:hidden">
          <div className="mx-auto max-w-7xl space-y-1 pt-2">
            {visibleLinks.map(([href, , label, Icon]) => {
              const active = href === "/" ? location.pathname === "/" : location.pathname.startsWith(href);
              return <Link key={href} to={href} onClick={() => setOpen(false)} className={`kos-nav-link w-full ${active ? "is-active" : ""}`}><Icon size={16} />{label}</Link>;
            })}
            <div className="mt-2 flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 sm:hidden"><div className="kos-avatar">{(user?.name || "U").slice(0, 1).toUpperCase()}</div><div className="min-w-0"><p className="truncate text-xs font-extrabold text-slate-900">{user?.name}</p><p className="truncate text-[10px] text-slate-500">{user?.role}{user?.department ? ` · ${user.department}` : ""}</p></div></div>
          </div>
        </div>
      )}
    </header>
  );
}
