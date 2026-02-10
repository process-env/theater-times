export interface Showtime {
  id: number;
  theater_name: string;
  movie_title: string;
  auditorium: string;
  start_time: string;
  end_time: string;
  language: string;
  format: string;
  rating: string;
  last_updated: string;
  status: "active" | "archived";
  created_at: string;
}

export interface CsvRow {
  theater_name: string;
  movie_title: string;
  auditorium: string;
  start_time: string;
  end_time: string;
  language: string;
  format: string;
  rating: string;
  last_updated: string;
}

export interface FieldDiff {
  field: string;
  oldValue: string;
  newValue: string;
}

export interface ShowtimeUpdate {
  existing: Showtime;
  incoming: CsvRow;
  diffs: FieldDiff[];
}

export interface ReconciliationResult {
  adds: CsvRow[];
  updates: ShowtimeUpdate[];
  archives: Showtime[];
  duplicatesRemoved: number;
}
