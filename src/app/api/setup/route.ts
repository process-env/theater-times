import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

export async function POST() {
  // Use service role or anon key — for the table creation we need
  // the SQL editor. This endpoint just verifies the table exists.
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  const { error } = await supabase.from("showtimes").select("id").limit(1);

  if (error) {
    return NextResponse.json(
      {
        ready: false,
        message:
          "Table 'showtimes' not found. Please run supabase/create-table.sql in the Supabase SQL Editor.",
        error: error.message,
      },
      { status: 503 }
    );
  }

  return NextResponse.json({ ready: true, message: "Database is ready." });
}
