import type {
  CsvRow,
  Showtime,
  FieldDiff,
  ShowtimeUpdate,
  ReconciliationResult,
} from "./types";

const WORD_TO_NUM: Record<string, string> = {
  zero: "0", one: "1", two: "2", three: "3", four: "4",
  five: "5", six: "6", seven: "7", eight: "8", nine: "9",
  ten: "10", eleven: "11", twelve: "12",
};

/**
 * Normalize auditorium name:
 * - Strip parenthesized content: "Auditorium 1 (Laser)" → "Auditorium 1"
 * - Expand abbreviations: "Aud 1" → "Auditorium 1"
 * - Convert number words to digits: "Auditorium Two" → "Auditorium 2"
 */
export function normalizeAuditorium(name: string): string {
  const cleaned = name
    .trim()
    .replace(/\(.*?\)/g, "") // remove parenthesized content
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .map((word) => WORD_TO_NUM[word.toLowerCase()] ?? word)
    .join(" ");

  // Normalize "Aud" → "Auditorium"
  return cleaned.replace(/^Aud\b/i, "Auditorium");
}

/**
 * Normalize a movie title for matching purposes.
 * Strips punctuation, collapses whitespace, lowercases, converts number words to digits.
 * "Spider Man - Homecoming" → "spider man homecoming"
 * "DUNE PART 2" → "dune part 2"
 * "Dune: Part Two" → "dune part 2"
 * "Inside   Out  2" → "inside out 2"
 */
export function normalizeTitle(title: string): string {
  return title
    .trim()
    .toLowerCase()
    .replace(/[\u2010-\u2015\u2212\uFE58\uFE63\uFF0D]/g, " ") // unicode hyphens → space
    .replace(/[^a-z0-9\s]/g, " ") // strip punctuation
    .replace(/\s+/g, " ") // collapse whitespace
    .trim()
    .split(" ")
    .map((word) => WORD_TO_NUM[word] ?? word) // "two" → "2"
    .join(" ");
}

/**
 * Normalize a timestamp to a consistent ISO string for matching.
 * Handles Supabase format ("+00:00") vs CSV format ("Z").
 */
function normalizeTime(time: string): string {
  return new Date(time).toISOString();
}

/**
 * Create a matching key from a row: normalized_title + normalized_start_time
 */
function matchKey(title: string, startTime: string): string {
  return `${normalizeTitle(title)}::${normalizeTime(startTime)}`;
}

/**
 * Compare two values and return a diff if different.
 */
function diffField(
  field: string,
  oldValue: string,
  newValue: string
): FieldDiff | null {
  if (oldValue !== newValue) {
    return { field, oldValue, newValue };
  }
  return null;
}

/**
 * Reconcile incoming CSV rows against existing DB showtimes.
 * Returns adds, updates (with field-level diffs), archives, and dedup count.
 */
export function reconcile(
  incoming: CsvRow[],
  existing: Showtime[]
): ReconciliationResult {
  // 1. Deduplicate incoming by match key (keep first occurrence)
  const seen = new Set<string>();
  const deduped: CsvRow[] = [];
  let duplicatesRemoved = 0;

  for (const row of incoming) {
    const key = matchKey(row.movie_title, row.start_time);
    if (seen.has(key)) {
      duplicatesRemoved++;
      continue;
    }
    seen.add(key);
    deduped.push(row);
  }

  // 2. Build lookup from existing active showtimes
  const existingMap = new Map<string, Showtime>();
  for (const show of existing) {
    if (show.status === "active") {
      const key = matchKey(show.movie_title, show.start_time);
      existingMap.set(key, show);
    }
  }

  // 3. Classify each incoming row
  const adds: CsvRow[] = [];
  const updates: ShowtimeUpdate[] = [];
  const matchedKeys = new Set<string>();

  for (const row of deduped) {
    const key = matchKey(row.movie_title, row.start_time);
    const existingShow = existingMap.get(key);

    if (!existingShow) {
      adds.push(row);
    } else {
      matchedKeys.add(key);
      // Compute field-level diffs
      const diffs: FieldDiff[] = [];
      // movie_title excluded — matched by normalization, we keep the canonical title
      const checks: [string, string, string, boolean][] = [
        ["auditorium", existingShow.auditorium, row.auditorium, false],
        ["end_time", existingShow.end_time, row.end_time, true],
        ["language", existingShow.language, row.language, false],
        ["format", existingShow.format, row.format, false],
        ["rating", existingShow.rating, row.rating, false],
        ["last_updated", existingShow.last_updated, row.last_updated, true],
        ["theater_name", existingShow.theater_name, row.theater_name, false],
      ];
      for (const [field, oldVal, newVal, isTime] of checks) {
        const o = isTime ? normalizeTime(oldVal) : oldVal;
        const n = isTime ? normalizeTime(newVal) : newVal;
        const diff = diffField(field, o, n);
        if (diff) diffs.push(diff);
      }
      if (diffs.length > 0) {
        updates.push({ existing: existingShow, incoming: row, diffs });
      }
    }
  }

  // 4. Find archives: active showtimes not matched by any incoming row
  const archives: Showtime[] = [];
  for (const [key, show] of existingMap) {
    if (!matchedKeys.has(key)) {
      archives.push(show);
    }
  }

  return { adds, updates, archives, duplicatesRemoved };
}
