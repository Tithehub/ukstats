/** Hand a browser-built file to the visitor. Call from a click handler. */
export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
export const downloadCsv = (csv: string, filename: string) =>
  downloadBlob(new Blob([csv], { type: "text/csv;charset=utf-8" }), filename);
