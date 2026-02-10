"use client";

import { useState, useMemo } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Showtime } from "@/lib/types";

type SortField =
  | "movie_title"
  | "auditorium"
  | "start_time"
  | "format"
  | "rating"
  | "status";
type SortDir = "asc" | "desc";

function formatTime(iso: string) {
  return new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function ShowtimesTable({ showtimes }: { showtimes: Showtime[] }) {
  const [search, setSearch] = useState("");
  const [formatFilter, setFormatFilter] = useState("all");
  const [ratingFilter, setRatingFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortField, setSortField] = useState<SortField>("start_time");
  const [sortDir, setSortDir] = useState<SortDir>("asc");

  const formats = useMemo(
    () => [...new Set(showtimes.map((s) => s.format))].sort(),
    [showtimes]
  );
  const ratings = useMemo(
    () => [...new Set(showtimes.map((s) => s.rating))].sort(),
    [showtimes]
  );

  const filtered = useMemo(() => {
    let result = [...showtimes];

    // Text search
    if (search) {
      const q = search.toLowerCase();
      result = result.filter(
        (s) =>
          s.movie_title.toLowerCase().includes(q) ||
          s.auditorium.toLowerCase().includes(q) ||
          s.theater_name.toLowerCase().includes(q)
      );
    }

    // Filters
    if (formatFilter !== "all") {
      result = result.filter((s) => s.format === formatFilter);
    }
    if (ratingFilter !== "all") {
      result = result.filter((s) => s.rating === ratingFilter);
    }
    if (statusFilter !== "all") {
      result = result.filter((s) => s.status === statusFilter);
    }

    // Sort
    result.sort((a, b) => {
      const aVal = a[sortField];
      const bVal = b[sortField];
      const cmp = aVal < bVal ? -1 : aVal > bVal ? 1 : 0;
      return sortDir === "asc" ? cmp : -cmp;
    });

    return result;
  }, [showtimes, search, formatFilter, ratingFilter, statusFilter, sortField, sortDir]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDir("asc");
    }
  };

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) return <span className="text-muted-foreground/30 ml-1">↕</span>;
    return <span className="ml-1">{sortDir === "asc" ? "↑" : "↓"}</span>;
  };

  if (showtimes.length === 0) {
    return (
      <div className="border rounded-lg p-12 text-center text-muted-foreground">
        <div className="text-4xl mb-3">🎬</div>
        <p className="font-medium">No showtimes yet</p>
        <p className="text-sm mt-1">
          Seed demo data or upload a CSV to get started.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <Input
          placeholder="Search movies, auditoriums..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-xs"
        />
        <Select value={formatFilter} onValueChange={setFormatFilter}>
          <SelectTrigger className="w-[130px]">
            <SelectValue placeholder="Format" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Formats</SelectItem>
            {formats.map((f) => (
              <SelectItem key={f} value={f}>
                {f}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={ratingFilter} onValueChange={setRatingFilter}>
          <SelectTrigger className="w-[130px]">
            <SelectValue placeholder="Rating" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Ratings</SelectItem>
            {ratings.map((r) => (
              <SelectItem key={r} value={r}>
                {r}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[130px]">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="archived">Archived</SelectItem>
          </SelectContent>
        </Select>
        <div className="ml-auto text-sm text-muted-foreground self-center">
          {filtered.length} of {showtimes.length} showtimes
        </div>
      </div>

      {/* Table */}
      <div className="border rounded-lg">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead
                className="cursor-pointer select-none"
                onClick={() => handleSort("movie_title")}
              >
                Movie <SortIcon field="movie_title" />
              </TableHead>
              <TableHead
                className="cursor-pointer select-none"
                onClick={() => handleSort("auditorium")}
              >
                Auditorium <SortIcon field="auditorium" />
              </TableHead>
              <TableHead
                className="cursor-pointer select-none"
                onClick={() => handleSort("start_time")}
              >
                Start Time <SortIcon field="start_time" />
              </TableHead>
              <TableHead>End Time</TableHead>
              <TableHead
                className="cursor-pointer select-none"
                onClick={() => handleSort("format")}
              >
                Format <SortIcon field="format" />
              </TableHead>
              <TableHead
                className="cursor-pointer select-none"
                onClick={() => handleSort("rating")}
              >
                Rating <SortIcon field="rating" />
              </TableHead>
              <TableHead>Language</TableHead>
              <TableHead
                className="cursor-pointer select-none"
                onClick={() => handleSort("status")}
              >
                Status <SortIcon field="status" />
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((show) => (
              <TableRow
                key={show.id}
                className={
                  show.status === "archived" ? "opacity-50" : undefined
                }
              >
                <TableCell className="font-medium">
                  {show.movie_title}
                </TableCell>
                <TableCell>{show.auditorium}</TableCell>
                <TableCell>{formatTime(show.start_time)}</TableCell>
                <TableCell>{formatTime(show.end_time)}</TableCell>
                <TableCell>
                  <Badge variant="outline">{show.format}</Badge>
                </TableCell>
                <TableCell>
                  <Badge variant="secondary">{show.rating}</Badge>
                </TableCell>
                <TableCell>{show.language}</TableCell>
                <TableCell>
                  <Badge
                    variant={
                      show.status === "active" ? "default" : "destructive"
                    }
                    className={
                      show.status === "active" ? "bg-green-600" : undefined
                    }
                  >
                    {show.status}
                  </Badge>
                </TableCell>
              </TableRow>
            ))}
            {filtered.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={8}
                  className="text-center text-muted-foreground py-8"
                >
                  No showtimes match your filters.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
