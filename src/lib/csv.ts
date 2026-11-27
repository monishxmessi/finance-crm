import { saveFile } from "./save";

/** Download rows as a CSV file (opens in Excel / Google Sheets). */
export function downloadCSV(filename: string, rows: Record<string, string | number | undefined>[]) {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const esc = (v: unknown) => {
    const s = v === undefined || v === null ? "" : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = [headers.join(","), ...rows.map((r) => headers.map((h) => esc(r[h])).join(","))].join("\n");
  return saveFile(filename, new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
}
