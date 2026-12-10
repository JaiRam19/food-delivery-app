export const money = (n?: number | null) =>
  n === undefined || n === null ? "—" : `₹${n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const dateTime = (s?: string) =>
  s ? new Date(s).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "—";

export const dateOnly = (s?: string) => (s ? new Date(s).toLocaleDateString("en-IN", { dateStyle: "medium" }) : "—");

export const isoDate = (d: Date) => d.toISOString().slice(0, 10);

export const cn = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");
