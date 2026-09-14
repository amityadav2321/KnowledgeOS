const STORAGE_KEY = "knowledgeos-session";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

// Demo credentials are intentionally exposed for the local/demo build.
export const users = [
  { name: "Aarav Employee", email: "employee@knowledgeos.demo", password: "employee123", role: "Employee", department: "IT" },
  { name: "Meera Manager", email: "manager@knowledgeos.demo", password: "manager123", role: "Reporting Manager", department: "IT" },
  { name: "Priya Admin", email: "admin@knowledgeos.demo", password: "admin123", role: "System Administrator", department: "IT" },
  { name: "Rohan HR", email: "hr@knowledgeos.demo", password: "hr123", role: "HR Administrator", department: "HR" },
  { name: "Neha IT Processor", email: "it.processor@knowledgeos.demo", password: "itprocessor123", role: "Department Processor", department: "IT" },
  { name: "Vikram Security Head", email: "security.head@knowledgeos.demo", password: "securityhead123", role: "Department Head", department: "INFORMATION_SECURITY" },
  { name: "Ananya Knowledge Admin", email: "knowledge@knowledgeos.demo", password: "knowledge123", role: "Knowledge Administrator", department: "HR" },
];

export const permissions = {
  Employee: ["home", "documents", "chat", "requests"],
  "Reporting Manager": ["home", "documents", "chat", "requests", "dashboard", "approve"],
  "Department Processor": ["home", "documents", "chat", "requests", "dashboard", "approve"],
  "Department Head": ["home", "documents", "chat", "requests", "dashboard", "approve"],
  "HR Administrator": ["home", "documents", "chat", "requests", "dashboard", "approve", "manage"],
  "Knowledge Administrator": ["home", "documents", "chat", "requests", "dashboard", "manage"],
  "System Administrator": ["home", "documents", "chat", "requests", "dashboard", "approve", "manage"],
  Manager: ["home", "documents", "chat", "requests", "dashboard", "approve"],
  Administrator: ["home", "documents", "chat", "requests", "dashboard", "approve", "manage"],
};

export const roleColors = {
  Employee: "bg-cyan-100 text-cyan-700",
  "Reporting Manager": "bg-amber-100 text-amber-700",
  "Department Processor": "bg-blue-100 text-blue-700",
  "Department Head": "bg-violet-100 text-violet-700",
  "HR Administrator": "bg-emerald-100 text-emerald-700",
  "Knowledge Administrator": "bg-indigo-100 text-indigo-700",
  "System Administrator": "bg-slate-900 text-white",
  Manager: "bg-amber-100 text-amber-700",
  Administrator: "bg-violet-100 text-violet-700",
};

export function getInitials(name = "") {
  return name.split(" ").map((word) => word[0]).join("").toUpperCase();
}

export async function signIn(email, password) {
  const response = await fetch(`${API_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || "Login failed");
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  return data.user;
}

export function session() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored).user : null;
  } catch { return null; }
}

export function token() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored).token : null;
  } catch { return null; }
}

export function signOut() { localStorage.removeItem(STORAGE_KEY); }

export function can(user, permission) {
  return Boolean(user && permissions[user.role]?.includes(permission));
}

export async function apiRequest(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token()}`,
      ...options.headers,
    },
  });
  let data = null;
  try { data = await response.json(); } catch { data = null; }
  if (!response.ok) throw new Error(data?.message || "Request failed");
  return response.status === 204 ? null : data;
}

export async function openProtectedPdf(path) {
  const response = await fetch(`${API_URL}${path}`, { headers: { Authorization: `Bearer ${token()}` } });
  if (!response.ok) {
    let data = null;
    try { data = await response.json(); } catch { /* PDF endpoint may return no JSON */ }
    throw new Error(data?.message || "Unable to open document");
  }
  const url = URL.createObjectURL(await response.blob());
  window.open(url, "_blank", "noopener,noreferrer");
  window.setTimeout(() => URL.revokeObjectURL(url), 60000);
}
