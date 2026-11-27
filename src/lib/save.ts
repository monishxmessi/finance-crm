/**
 * Offer a generated file to the user. Uses the hosted demo's `downloads`
 * capability when present, otherwise a normal browser download.
 */
type Downloads = { save: (f: { filename: string; data: Blob }) => Promise<unknown> };
type ClaudeHost = { use?: (name: string) => Promise<unknown> };

export async function saveFile(filename: string, data: Blob): Promise<boolean> {
  const host = (globalThis as { claude?: ClaudeHost }).claude;
  if (host?.use) {
    try {
      const d = (await host.use("downloads")) as Downloads | null;
      if (d) {
        await d.save({ filename, data });
        return true;
      }
    } catch {
      return false; // declined or unavailable
    }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(data);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  return true;
}
