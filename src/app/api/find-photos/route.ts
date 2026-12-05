import { NextRequest, NextResponse } from "next/server";

interface SerperImageItem {
  title?: string;
  imageUrl?: string;
  thumbnailUrl?: string;
  imageWidth?: number;
  imageHeight?: number;
  source?: string;
  domain?: string;
  link?: string;
}

interface LookupTarget {
  id: string;
  name: string;
  company?: string;
  role?: string;
}

function scoreImageCandidate(item: SerperImageItem, name: string): number {
  let score = 0;
  const domain = (item.domain || item.link || "").toLowerCase();
  const title = (item.title || "").toLowerCase();
  const imgUrl = (item.imageUrl || "").toLowerCase();

  // Strongly prefer LinkedIn & professional profile headshots
  if (domain.includes("linkedin.com") || imgUrl.includes("licdn.com")) {
    score += 50;
  }
  // Prefer images whose title mentions the person's first or last name
  const nameParts = name
    .toLowerCase()
    .split(/\s+/)
    .filter((p) => p.length > 2);
  for (const part of nameParts) {
    if (title.includes(part)) score += 12;
  }

  // Prefer roughly square or vertical portrait crops over wide banner logos
  if (item.imageWidth && item.imageHeight) {
    const ratio = item.imageWidth / item.imageHeight;
    if (ratio >= 0.7 && ratio <= 1.35) score += 20;
    else if (ratio > 1.8) score -= 15;
  }

  // Avoid obvious logos/icons
  if (
    title.includes("logo") ||
    imgUrl.includes("logo") ||
    imgUrl.includes(".svg")
  ) {
    score -= 40;
  }

  return score;
}

async function searchPersonPhotos(
  apiKey: string,
  person: LookupTarget
): Promise<{ bestUrl: string | null; candidates: string[] }> {
  const companyPart =
    person.company && person.company !== "Independent"
      ? ` "${person.company}"`
      : "";

  const queries = [
    `"${person.name}"${companyPart} LinkedIn`,
    `${person.name}${companyPart} headshot`,
  ];

  for (const q of queries) {
    try {
      const res = await fetch("https://google.serper.dev/images", {
        method: "POST",
        headers: {
          "X-API-KEY": apiKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ q, num: 8 }),
        signal: AbortSignal.timeout(8000),
      });

      if (!res.ok) {
        if (res.status === 401 || res.status === 403) {
          throw new Error(
            "Invalid Serper API key. Double-check your key from serper.dev!"
          );
        }
        continue;
      }

      const data = await res.json();
      const images: SerperImageItem[] = Array.isArray(data.images)
        ? data.images
        : [];

      const ranked = images
        .filter((img) => Boolean(img.thumbnailUrl || img.imageUrl))
        .map((img) => ({
          // Prefer Google's fast cached thumbnailUrl so LinkedIn CDN never blocks loading!
          url: img.thumbnailUrl || img.imageUrl || "",
          score: scoreImageCandidate(img, person.name),
        }))
        .sort((a, b) => b.score - a.score);

      if (ranked.length > 0) {
        const uniqueUrls = Array.from(new Set(ranked.map((r) => r.url))).slice(
          0,
          4
        );
        return {
          bestUrl: uniqueUrls[0] || null,
          candidates: uniqueUrls,
        };
      }
    } catch (err) {
      if (err instanceof Error && err.message.includes("Invalid Serper")) {
        throw err;
      }
    }
  }

  return { bestUrl: null, candidates: [] };
}

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.SERPER_API_KEY?.trim();
    if (!apiKey || apiKey === "your_serper_api_key_here") {
      return NextResponse.json(
        {
          error:
            "SERPER_API_KEY isn't connected yet. Grab 2,500 free Google Images searches at https://serper.dev and paste your key!",
          code: "MISSING_SERPER_KEY",
        },
        { status: 400 }
      );
    }

    const body = await req.json();
    const targets = (body.attendees || []) as LookupTarget[];

    if (!Array.isArray(targets) || targets.length === 0) {
      return NextResponse.json(
        { error: "No attendees provided for photo lookup." },
        { status: 400 }
      );
    }

    // Batch up to 20 attendees smoothly in chunks of 5
    const capped = targets.slice(0, 20);
    const results: Record<
      string,
      { bestUrl: string | null; candidates: string[] }
    > = {};

    const chunkSize = 5;
    for (let i = 0; i < capped.length; i += chunkSize) {
      const slice = capped.slice(i, i + chunkSize);
      const batch = await Promise.all(
        slice.map(async (person) => ({
          id: person.id,
          data: await searchPersonPhotos(apiKey, person),
        }))
      );
      for (const item of batch) {
        results[item.id] = item.data;
      }
    }

    const foundCount = Object.values(results).filter((r) => r.bestUrl).length;
    return NextResponse.json({ results, foundCount });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Google Images lookup failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
