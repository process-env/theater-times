"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { CsvUpload } from "./csv-upload";
import { ShowtimesTable } from "./showtimes-table";
import { getShowtimes, clearSchedule, seedExistingData } from "@/lib/actions";
import type { Showtime } from "@/lib/types";

export function ShowtimesPage() {
  const [showtimes, setShowtimes] = useState<Showtime[]>([]);
  const [loading, setLoading] = useState(true);
  const [clearOpen, setClearOpen] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  const fetchShowtimes = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getShowtimes();
      setShowtimes(data);
    } catch (err) {
      console.error("Failed to fetch showtimes:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchShowtimes();
  }, [fetchShowtimes]);

  const handleClear = async () => {
    setActionLoading(true);
    try {
      await clearSchedule();
      setShowtimes([]);
      setClearOpen(false);
    } catch (err) {
      console.error("Failed to clear:", err);
    } finally {
      setActionLoading(false);
    }
  };

  const handleSeed = async () => {
    setActionLoading(true);
    try {
      await seedExistingData();
      await fetchShowtimes();
    } catch (err) {
      console.error("Failed to seed:", err);
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 py-8 space-y-8">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              Theater Showtimes
            </h1>
            <p className="text-muted-foreground mt-1">
              Manage and reconcile partner showtime data for Downtown Cinema 7
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={handleSeed}
              disabled={actionLoading}
            >
              {actionLoading ? "Loading..." : "Seed Demo Data"}
            </Button>
            <Dialog open={clearOpen} onOpenChange={setClearOpen}>
              <DialogTrigger asChild>
                <Button
                  variant="destructive"
                  disabled={showtimes.length === 0}
                >
                  Clear Schedule
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Clear entire schedule?</DialogTitle>
                  <DialogDescription>
                    This will permanently delete all {showtimes.length}{" "}
                    showtime(s). This action cannot be undone.
                  </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                  <Button
                    variant="outline"
                    onClick={() => setClearOpen(false)}
                    disabled={actionLoading}
                  >
                    Cancel
                  </Button>
                  <Button
                    variant="destructive"
                    onClick={handleClear}
                    disabled={actionLoading}
                  >
                    {actionLoading ? "Clearing..." : "Yes, Clear All"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* CSV Upload */}
        <CsvUpload onApplied={fetchShowtimes} />

        {/* Showtimes Table */}
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full" />
          </div>
        ) : (
          <ShowtimesTable showtimes={showtimes} />
        )}
      </div>
    </div>
  );
}
