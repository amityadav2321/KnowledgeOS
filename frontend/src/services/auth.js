const STORAGE_KEY = "knowledgeos-session";

const API_URL =
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000/api";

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
  Employee: [
    "home",
    "documents",
    "chat",
    "requests",
  ],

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

export const roleColors = {
  Employee: "bg-cyan-100 text-cyan-700",

  Manager: "bg-amber-100 text-amber-700",

  Administrator:
    "bg-violet-100 text-violet-700",
};

export function getInitials(name = "") {
  return name
    .split(" ")
    .map((word) => word[0])
    .join("")
    .toUpperCase();
}

export async function signIn(
  email,
  password
) {
  const response = await fetch(
    `${API_URL}/auth/login`,
    {
      method: "POST",

      headers: {
        "Content-Type":
          "application/json",
      },

      body: JSON.stringify({
        email,
        password,
      }),
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.message || "Login failed"
    );
  }

  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(data)
  );

  return data.user;
}

export function session() {
  try {
    const stored =
      localStorage.getItem(
        STORAGE_KEY
      );

    return stored
      ? JSON.parse(stored).user
      : null;
  } catch {
    return null;
  }
}

export function token() {
  try {
    const stored =
      localStorage.getItem(
        STORAGE_KEY
      );

    return stored
      ? JSON.parse(stored).token
      : null;
  } catch {
    return null;
  }
}

export function signOut() {
  localStorage.removeItem(
    STORAGE_KEY
  );
}

export function can(
  user,
  permission
) {
  if (!user) {
    return false;
  }

  return permissions[
    user.role
  ]?.includes(permission);
}

export async function apiRequest(
  path,
  options = {}
) {
  const response = await fetch(
    `${API_URL}${path}`,
    {
      ...options,

      headers: {
        "Content-Type":
          "application/json",

        Authorization: `Bearer ${token()}`,

        ...options.headers,
      },
    }
  );

  let data = null;

  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    throw new Error(
      data?.message ||
        "Request failed"
    );
  }

  return response.status === 204
    ? null
    : data;
}