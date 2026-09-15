const STORAGE_KEY = "knowledgeos-session";
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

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
  return name.split(" ").filter(Boolean).map((word) => word[0]).join("").toUpperCase();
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
  } catch {
    return null;
  }
}

export function token() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored).token : null;
  } catch {
    return null;
  }
}

export function signOut() {
  localStorage.removeItem(STORAGE_KEY);
}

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
  try { data = await response.json(); } catch {}
  if (!response.ok) throw new Error(data?.message || "Request failed");
  return response.status === 204 ? null : data;
}

export async function signUp(name, email, password) {
  const response = await fetch(`${API_URL}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, email, password }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || "Unable to create account");
  return data;
}

/**
 * Fetch a protected PDF with the current session token and return a browser-safe
 * Blob URL. This is required because the protected endpoint cannot receive the
 * Authorization header when used directly as an iframe/object URL.
 */
export async function fetchProtectedPdf(path) {
  const response = await fetch(`${API_URL}${path}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token()}`,
      Accept: "application/pdf",
    },
    cache: "no-store",
  });

  if (!response.ok) {
    let message = "Unable to open document";
    try {
      const data = await response.json();
      message = data?.message || data?.detail || message;
    } catch {}
    throw new Error(message);
  }

  const contentType = response.headers.get("content-type") || "";
  const blob = await response.blob();
  if (!blob.size) throw new Error("The document server returned an empty PDF.");
  if (!contentType.toLowerCase().includes("pdf") && blob.type !== "application/pdf") {
    throw new Error("The document server did not return a PDF.");
  }

  return URL.createObjectURL(new Blob([blob], { type: "application/pdf" }));
}

export async function openProtectedPdf(path) {
  // The tab is opened synchronously from the click handler to avoid popup
  // blockers. Navigation happens after the authenticated PDF fetch completes.
  const popup = window.open("about:blank", "_blank");
  if (!popup) throw new Error("Your browser blocked the document tab. Please allow pop-ups for KnowledgeOS.");

  popup.document.title = "KnowledgeOS · Document";
  try {
    const url = await fetchProtectedPdf(path);
    popup.location.href = url;
    window.setTimeout(() => URL.revokeObjectURL(url), 120000);
  } catch (error) {
    popup.close();
    throw error;
  }
}
