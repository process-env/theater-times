"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { applyChanges } from "@/lib/actions";
import type { ReconciliationResult } from "@/lib/types";

function formatTime(iso: string) {
  return new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function PreviewChanges({
  result,
  fileName,
  onCancel,
  onApplied,
}: {
  result: ReconciliationResult;
  fileName: string | null;
  onCancel: () => void;
  onApplied: () => void;
}) {
  const [isApplying, setIsApplying] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const totalChanges =
    result.adds.length + result.updates.length + result.archives.length;

  const handleApply = async () => {
    setIsApplying(true);
    try {
      const res = await applyChanges(result);
      setMessage(res.message);
      setTimeout(() => onApplied(), 1500);
    } catch (err) {
      setMessage(
        err instanceof Error ? err.message : "Failed to apply changes."
      );
      setIsApplying(false);
    }
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-lg">Preview Changes</CardTitle>
              <p className="text-sm text-muted-foreground mt-1">
                {fileName} — {totalChanges} change
                {totalChanges !== 1 ? "s" : ""} detected
                {result.duplicatesRemoved > 0 && (
                  <span>
                    {" "}
                    ({result.duplicatesRemoved} duplicate
                    {result.duplicatesRemoved !== 1 ? "s" : ""} removed)
                  </span>
                )}
              </p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={onCancel} disabled={isApplying}>
                Cancel
              </Button>
              <Button
                onClick={handleApply}
                disabled={isApplying || totalChanges === 0}
              >
                {isApplying ? "Applying..." : `Apply ${totalChanges} Changes`}
              </Button>
            </div>
          </div>
          {message && (
            <p className="text-sm font-medium text-primary mt-2">{message}</p>
          )}
        </CardHeader>
      </Card>

      {/* Adds */}
      {result.adds.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Badge variant="default" className="bg-green-600">
                +{result.adds.length}
              </Badge>
              New Showtimes
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Movie</TableHead>
                  <TableHead>Auditorium</TableHead>
                  <TableHead>Time</TableHead>
                  <TableHead>Format</TableHead>
                  <TableHead>Rating</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {result.adds.map((row, i) => (
                  <TableRow key={i}>
                    <TableCell className="font-medium">
                      {row.movie_title}
                    </TableCell>
                    <TableCell>{row.auditorium}</TableCell>
                    <TableCell className="text-sm">
                      {formatTime(row.start_time)} — {formatTime(row.end_time)}
                    </TableCell>
                    <TableCell>{row.format}</TableCell>
                    <TableCell>{row.rating}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Updates */}
      {result.updates.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Badge variant="default" className="bg-blue-600">
                ~{result.updates.length}
              </Badge>
              Updated Showtimes
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 pt-0">
            {result.updates.map((update, i) => (
              <div key={i} className="border rounded-md p-3">
                <div className="font-medium text-sm mb-2">
                  {update.existing.movie_title}{" "}
                  <span className="text-muted-foreground font-normal">
                    — {formatTime(update.existing.start_time)}
                  </span>
                </div>
                <div className="space-y-1">
                  {update.diffs.map((diff, j) => (
                    <div key={j} className="text-sm flex items-center gap-2">
                      <Badge variant="outline" className="text-xs font-mono">
                        {diff.field}
                      </Badge>
                      <span className="text-red-500 line-through">
                        {diff.oldValue}
                      </span>
                      <span className="text-muted-foreground">→</span>
                      <span className="text-green-600 font-medium">
                        {diff.newValue}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Archives */}
      {result.archives.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Badge variant="destructive">-{result.archives.length}</Badge>
              Archived Showtimes
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Movie</TableHead>
                  <TableHead>Auditorium</TableHead>
                  <TableHead>Time</TableHead>
                  <TableHead>Format</TableHead>
                  <TableHead>Rating</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {result.archives.map((show) => (
                  <TableRow key={show.id} className="text-muted-foreground">
                    <TableCell className="font-medium">
                      {show.movie_title}
                    </TableCell>
                    <TableCell>{show.auditorium}</TableCell>
                    <TableCell className="text-sm">
                      {formatTime(show.start_time)} —{" "}
                      {formatTime(show.end_time)}
                    </TableCell>
                    <TableCell>{show.format}</TableCell>
                    <TableCell>{show.rating}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {totalChanges === 0 && (
        <Card>
          <CardContent className="p-8 text-center text-muted-foreground">
            No changes detected. The CSV matches the current schedule.
          </CardContent>
        </Card>
      )}
    </div>
  );
}
