import Papa from "papaparse";
import type { CsvRow } from "./types";

const HEADER_MAP: Record<string, keyof CsvRow> = {
  theater_name: "theater_name",
  movie_title: "movie_title",
  auditorium: "auditorium",
  start_time: "start_time",
  end_time: "end_time",
  language: "language",
  format: "format",
  rating: "rating",
  last_updated: "last_updated",
};

function normalizeHeader(header: string): string {
  return header.trim().toLowerCase().replace(/\s+/g, "_");
}

export function parseCsv(file: File): Promise<CsvRow[]> {
  return new Promise((resolve, reject) => {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (header) => {
        const normalized = normalizeHeader(header);
        return HEADER_MAP[normalized] || normalized;
      },
      transform: (value) => value.trim(),
      complete: (results) => {
        const rows = results.data as CsvRow[];
        // Basic validation: ensure required fields exist
        const valid = rows.filter(
          (row) => row.movie_title && row.start_time
        );
        resolve(valid);
      },
      error: (error: Error) => {
        reject(error);
      },
    });
  });
}
