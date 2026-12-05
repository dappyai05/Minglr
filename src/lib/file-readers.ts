import * as XLSX from "xlsx";

/**
 * Reads an uploaded Excel (.xlsx, .xls) or CSV file buffer into a clean text table
 * that Gemini can extract attendees from accurately.
 */
export function parseSpreadsheetBuffer(buffer: Buffer): string {
  const workbook = XLSX.read(buffer, { type: "buffer" });
  const sections: string[] = [];

  for (const sheetName of workbook.SheetNames.slice(0, 3)) {
    const sheet = workbook.Sheets[sheetName];
    if (!sheet) continue;
    const csv = XLSX.utils.sheet_to_csv(sheet, { blankrows: false });
    if (csv.trim()) {
      sections.push(`--- Sheet: ${sheetName} ---\n${csv.trim()}`);
    }
  }

  const combined = sections.join("\n\n");
  // Keep payload manageable for fast ranking
  return combined.slice(0, 60000);
}

/**
 * Fetches a public event directory URL (e.g. Luma, Eventbrite, conference speaker page)
 * and strips HTML tags into clean readable text.
 */
export async function fetchPublicUrlText(rawUrl: string): Promise<string> {
  const url = new URL(rawUrl);
  if (!["http:", "https:"].includes(url.protocol)) {
    throw new Error("Only http:// or https:// event links are supported.");
  }

  const res = await fetch(url.toString(), {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0 Safari/537.36",
      Accept: "text/html,application/xhtml+xml,text/plain",
    },
    signal: AbortSignal.timeout(12000),
  });

  if (!res.ok) {
    throw new Error(
      `Couldn't open that webpage (status ${res.status}). Try copying and pasting the guest list text or uploading a screenshot instead!`
    );
  }

  const html = await res.text();
  // Strip script/style blocks and HTML tags into readable plain text
  const cleaned = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, "\n")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();

  if (cleaned.length < 40) {
    throw new Error(
      "That page appears to hide its attendee list behind a login. Try pasting the copied text or taking a quick screenshot!"
    );
  }

  return cleaned.slice(0, 50000);
}
