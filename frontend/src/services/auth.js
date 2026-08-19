const key = "knowledgeos-session";
const api = "http://localhost:5000/api";

export const users = [
  {
    email: "employee@knowledgeos.demo",
    password: "employee123",
    name: "Aarav Employee",
    role: "Employee",
  },
  {
    email: "manager@knowledgeos.demo",
    password: "manager123",
    name: "Meera Manager",
    role: "Manager",
  },
  {
    email: "admin@knowledgeos.demo",
    password: "admin123",
    name: "Priya Admin",
    role: "Administrator",
  },
];

export const permissions = {
  Employee: ["home", "documents", "chat", "requests"],

  Manager: [
    "home",
    "documents",
    "chat",
    "requests",
    "dashboard",
    "approve",
  ],

  Administrator: [
    "home",
    "documents",
    "chat",
    "requests",
    "dashboard",
    "approve",
    "manage",
  ],
};

export async function signIn(email, password) {
  const response = await fetch(`${api}/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email,
      password,
    }),
  });

  if (!response.ok) {
    throw new Error((await response.json()).message);
  }

  const data = await response.json();

  localStorage.setItem(key, JSON.stringify(data));

  return data.user;
}

export function session() {
  try {
    return JSON.parse(localStorage.getItem(key))?.user || null;
  } catch {
    return null;
  }
}

export function signOut() {
  localStorage.removeItem(key);
}

export function can(user, permission) {
  return Boolean(
    user && permissions[user.role]?.includes(permission)
  );
}

export function token() {
  try {
    return JSON.parse(localStorage.getItem(key))?.token;
  } catch {
    return null;
  }
}

export async function apiRequest(path, options = {}) {
  const response = await fetch(`${api}${path}`, {
    ...options,

    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token()}`,
      ...options.headers,
    },
  });

  if (!response.ok) {
    throw new Error(
      (await response.json()).message || "Request failed"
    );
  }

  return response.status === 204
    ? null
    : response.json();
}