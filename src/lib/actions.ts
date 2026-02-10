"use server";

import { createClient } from "./supabase/server";
import { reconcile, normalizeAuditorium } from "./reconcile";
import type { CsvRow, ReconciliationResult, Showtime } from "./types";
import { revalidatePath } from "next/cache";

export async function getShowtimes(): Promise<Showtime[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("showtimes")
    .select("*")
    .order("start_time", { ascending: true });

  if (error) throw new Error(error.message);
  return data as Showtime[];
}

export async function reconcileCSV(
  rows: CsvRow[]
): Promise<ReconciliationResult> {
  const supabase = await createClient();
  const { data: existing, error } = await supabase
    .from("showtimes")
    .select("*")
    .eq("status", "active");

  if (error) throw new Error(error.message);
  return reconcile(rows, existing as Showtime[]);
}

export async function applyChanges(
  result: ReconciliationResult
): Promise<{ success: boolean; message: string }> {
  const supabase = await createClient();

  // 1. Insert new showtimes
  if (result.adds.length > 0) {
    const inserts = result.adds.map((row) => ({
      theater_name: row.theater_name,
      movie_title: row.movie_title,
      auditorium: normalizeAuditorium(row.auditorium),
      start_time: row.start_time,
      end_time: row.end_time,
      language: row.language,
      format: row.format,
      rating: row.rating,
      last_updated: row.last_updated,
      status: "active",
    }));
    const { error } = await supabase.from("showtimes").insert(inserts);
    if (error) throw new Error(`Insert failed: ${error.message}`);
  }

  // 2. Update changed showtimes (keep existing canonical title)
  for (const update of result.updates) {
    const { error } = await supabase
      .from("showtimes")
      .update({
        auditorium: normalizeAuditorium(update.incoming.auditorium),
        end_time: update.incoming.end_time,
        language: update.incoming.language,
        format: update.incoming.format,
        rating: update.incoming.rating,
        last_updated: update.incoming.last_updated,
        theater_name: update.incoming.theater_name,
      })
      .eq("id", update.existing.id);
    if (error) throw new Error(`Update failed: ${error.message}`);
  }

  // 3. Archive removed showtimes
  if (result.archives.length > 0) {
    const archiveIds = result.archives.map((s) => s.id);
    const { error } = await supabase
      .from("showtimes")
      .update({ status: "archived" })
      .in("id", archiveIds);
    if (error) throw new Error(`Archive failed: ${error.message}`);
  }

  revalidatePath("/");
  const total =
    result.adds.length + result.updates.length + result.archives.length;
  return {
    success: true,
    message: `Applied ${total} changes: ${result.adds.length} added, ${result.updates.length} updated, ${result.archives.length} archived.`,
  };
}

export async function clearSchedule(): Promise<{
  success: boolean;
  message: string;
}> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("showtimes")
    .delete()
    .neq("id", 0); // delete all rows

  if (error) throw new Error(`Clear failed: ${error.message}`);
  revalidatePath("/");
  return { success: true, message: "Schedule cleared." };
}

export async function seedExistingData(): Promise<{
  success: boolean;
  message: string;
}> {
  const supabase = await createClient();

  const seedData = [
    {
      theater_name: "Downtown Cinema 7",
      movie_title: "Spider\u2011Man: Homecoming",
      auditorium: "Auditorium 1",
      start_time: "2025-03-15T18:00:00Z",
      end_time: "2025-03-15T20:13:00Z",
      language: "EN",
      format: "2D",
      rating: "PG-13",
      last_updated: "2025-03-10T12:00:00Z",
      status: "active",
    },
    {
      theater_name: "Downtown Cinema 7",
      movie_title: "Inside Out 2",
      auditorium: "Auditorium 2",
      start_time: "2025-03-15T17:30:00Z",
      end_time: "2025-03-15T19:20:00Z",
      language: "EN",
      format: "3D",
      rating: "PG",
      last_updated: "2025-03-10T12:00:00Z",
      status: "active",
    },
    {
      theater_name: "Downtown Cinema 7",
      movie_title: "Dune: Part Two",
      auditorium: "Auditorium 1",
      start_time: "2025-03-15T20:00:00Z",
      end_time: "2025-03-15T22:46:00Z",
      language: "EN",
      format: "2D",
      rating: "PG-13",
      last_updated: "2025-03-10T12:00:00Z",
      status: "active",
    },
    {
      theater_name: "Downtown Cinema 7",
      movie_title: "Dune: Part Two",
      auditorium: "Auditorium 1",
      start_time: "2025-03-15T22:45:00Z",
      end_time: "2025-03-16T01:31:00Z",
      language: "EN",
      format: "2D",
      rating: "PG-13",
      last_updated: "2025-03-10T12:00:00Z",
      status: "active",
    },
    {
      theater_name: "Downtown Cinema 7",
      movie_title: "Wonka",
      auditorium: "Auditorium 3",
      start_time: "2025-03-15T16:00:00Z",
      end_time: "2025-03-15T17:56:00Z",
      language: "EN",
      format: "2D",
      rating: "PG",
      last_updated: "2025-03-10T12:00:00Z",
      status: "active",
    },
    {
      theater_name: "Downtown Cinema 7",
      movie_title: "Oppenheimer",
      auditorium: "Auditorium 4",
      start_time: "2025-03-15T21:00:00Z",
      end_time: "2025-03-16T00:00:00Z",
      language: "EN",
      format: "IMAX",
      rating: "PG-13",
      last_updated: "2025-03-10T12:00:00Z",
      status: "active",
    },
  ];

  // Clear existing first
  await supabase.from("showtimes").delete().neq("id", 0);

  const { error } = await supabase.from("showtimes").insert(seedData);
  if (error) throw new Error(`Seed failed: ${error.message}`);

  revalidatePath("/");
  return { success: true, message: `Seeded ${seedData.length} showtimes.` };
}
