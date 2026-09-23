const knownLabels = {
  FINANCE_PROCUREMENT: "Finance & Procurement",
  ADMINISTRATION_FACILITIES: "Administration & Facilities",
  INFORMATION_SECURITY: "Information Security",
  HR: "Human Resources",
  IT: "Information Technology",
  WFH: "Work From Home",
};

export function displayLabel(value) {
  if (value == null || value === "") return "—";
  const raw = String(value).trim();
  if (knownLabels[raw.toUpperCase()]) return knownLabels[raw.toUpperCase()];
  if (!/^[A-Z0-9]+(?:[_-][A-Z0-9]+)*$/.test(raw)) return raw;
  return raw
    .toLowerCase()
    .split(/[_-]/)
    .map((word) => ({ it: "IT", hr: "HR", ai: "AI", api: "API", wfh: "WFH" })[word] || word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}
