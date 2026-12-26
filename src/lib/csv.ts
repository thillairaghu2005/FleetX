import { sanitizeCsvCell } from "@/lib/security/sanitize";

export function exportToCsv<T extends Record<string, unknown>>(
  filename: string,
  rows: T[],
  columns?: { key: keyof T; label: string }[]
): void {
  if (typeof window === "undefined" || rows.length === 0) return;

  const cols =
    columns ??
    Object.keys(rows[0]).map((key) => ({ key: key as keyof T, label: key }));

  const header = cols.map((c) => sanitizeCsvCell(c.label)).join(",");
  const body = rows.map((row) =>
    cols.map((c) => sanitizeCsvCell(row[c.key])).join(",")
  );
  const csv = [header, ...body].join("\r\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute(
    "download",
    filename.endsWith(".csv") ? filename : `${filename}.csv`
  );
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
