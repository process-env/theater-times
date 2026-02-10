# Theater Showtimes Admin

A Next.js admin app for ingesting partner CSV showtime data, reconciling it against the current schedule, and managing showtimes for a single theater.

## Live Demo

> **Deploy URL:** _(add after Vercel deploy)_

## Getting Started

### Prerequisites

- Node.js 18+
- A Supabase project (free tier works)

### 1. Clone and install

```bash
git clone <repo-url>
cd theater-showtimes
npm install
```

### 2. Set up Supabase

Create a Supabase project and run this SQL in the **SQL Editor**:

```sql
CREATE TABLE IF NOT EXISTS showtimes (
  id BIGSERIAL PRIMARY KEY,
  theater_name TEXT NOT NULL,
  movie_title TEXT NOT NULL,
  auditorium TEXT NOT NULL,
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ NOT NULL,
  language TEXT NOT NULL DEFAULT 'EN',
  format TEXT NOT NULL DEFAULT '2D',
  rating TEXT NOT NULL,
  last_updated TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE showtimes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "showtimes_allow_all" ON showtimes
  FOR ALL USING (true) WITH CHECK (true);
```

### 3. Configure environment

Create `.env.local` in the project root:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

### 4. Run

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Features

- **CSV Upload** — Drag-and-drop or file picker for partner CSV drops
- **Preview Changes** — Groups actions before applying: adds, updates (field-level diffs), archives
- **Showtimes Table** — Sortable by any column, filterable by movie title, format, rating, and status
- **Clear Schedule** — Resets table state with confirmation dialog
- **Seed Demo Data** — One-click load of sample existing showtimes for testing
- **Database Persistence** — All data stored in Supabase PostgreSQL

## Architecture

```
src/
├── app/
│   ├── page.tsx                  # Entry point → ShowtimesPage
│   ├── layout.tsx                # Root layout
│   └── api/setup/route.ts        # DB health check endpoint
├── components/
│   ├── showtimes-page.tsx        # Main page (client component, state orchestration)
│   ├── csv-upload.tsx            # CSV upload with drag-and-drop
│   ├── preview-changes.tsx       # Preview screen: adds/updates/archives
│   ├── showtimes-table.tsx       # Sortable, filterable data table
│   └── ui/                       # shadcn/ui primitives
└── lib/
    ├── actions.ts                # Server Actions (CRUD, reconcile, seed, clear)
    ├── reconcile.ts              # Matching + diff engine
    ├── csv.ts                    # PapaParse wrapper
    ├── types.ts                  # TypeScript interfaces
    └── supabase/
        ├── client.ts             # Browser Supabase client
        └── server.ts             # Server Supabase client
```

## Key Technical Decisions

### 1. Reconciliation: Normalized title + start time matching

The unique key for matching showtimes is `normalize(movie_title) + start_time`. This avoids needing fuzzy matching libraries or NLP.

**Title normalization** (`normalizeTitle`):
- Trim and collapse whitespace
- Lowercase
- Replace unicode hyphens (non-breaking, em dash, etc.) with spaces
- Strip all remaining punctuation
- Convert number words to digits (`"two"` → `"2"`)

Examples:
| Input | Normalized |
|-------|-----------|
| `"Spider‑Man: Homecoming"` | `"spider man homecoming"` |
| `"  Spider Man - Homecoming  "` | `"spider man homecoming"` |
| `"DUNE PART 2"` | `"dune part 2"` |
| `"Dune: Part Two"` | `"dune part 2"` |
| `"Inside   Out  2"` | `"inside out 2"` |

**Timestamp normalization**: Converts all timestamps to ISO 8601 via `new Date(time).toISOString()` to handle Supabase format (`+00:00`) vs CSV format (`Z`).

### 2. Auditorium normalization

When storing auditorium names, the app normalizes:
- Number words to digits: `"Auditorium Two"` → `"Auditorium 2"`
- Abbreviations expanded: `"Aud 1"` → `"Auditorium 1"`
- Parenthesized content stripped: `"Auditorium 1 (Laser)"` → `"Auditorium 1"`

### 3. Canonical title preservation

On updates, the existing (canonical) movie title is preserved — the messy incoming title is only used for matching, not for overwriting. This prevents data quality degradation.

### 4. Client-side CSV parse, server-side reconcile

- **PapaParse** runs in the browser for instant feedback (no upload API needed)
- Parsed rows are sent to a **Server Action** which queries the DB and runs the reconciliation
- This keeps file handling simple while keeping DB access secure on the server

### 5. Supabase + Server Actions (no REST API layer)

- Next.js Server Actions handle all mutations directly
- No need for separate API routes for CRUD operations
- Supabase client uses `@supabase/ssr` for proper cookie-based auth in server context

### 6. Deduplication

Incoming CSV rows are deduplicated by match key before reconciliation. If `Kung Fu Panda 4` at `18:30` appears twice, only the first occurrence is processed.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 16 (App Router) |
| Language | TypeScript |
| Database | PostgreSQL via Supabase |
| ORM/Client | @supabase/supabase-js + @supabase/ssr |
| CSV Parsing | PapaParse |
| UI Components | shadcn/ui (Radix + Tailwind CSS v4) |
| Deployment | Vercel |

## Sample Data

Two test CSV files are included in `/public`:

- **`existing-data.csv`** — The 6 original showtimes (or use the "Seed Demo Data" button)
- **`new-partner-drop.csv`** — The messy partner drop with expected results:
  - 1 add (Kung Fu Panda 4)
  - 4 updates (Spider-Man, Inside Out 2, both Dune entries)
  - 2 archives (Wonka, Oppenheimer)
  - 1 duplicate removed
