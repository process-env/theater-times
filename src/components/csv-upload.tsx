"use client";

import { useCallback, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { parseCsv } from "@/lib/csv";
import { reconcileCSV } from "@/lib/actions";
import type { CsvRow, ReconciliationResult } from "@/lib/types";
import { PreviewChanges } from "./preview-changes";

export function CsvUpload({ onApplied }: { onApplied: () => void }) {
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState<ReconciliationResult | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const processFile = useCallback(async (file: File) => {
    setError(null);
    setIsProcessing(true);
    setFileName(file.name);
    try {
      const rows: CsvRow[] = await parseCsv(file);
      if (rows.length === 0) {
        setError("No valid rows found in CSV.");
        setIsProcessing(false);
        return;
      }
      const reconciliation = await reconcileCSV(rows);
      setResult(reconciliation);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to process CSV.");
    } finally {
      setIsProcessing(false);
    }
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const file = e.dataTransfer.files[0];
      if (file && file.name.endsWith(".csv")) {
        processFile(file);
      } else {
        setError("Please drop a .csv file.");
      }
    },
    [processFile]
  );

  const handleFileInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) processFile(file);
      e.target.value = "";
    },
    [processFile]
  );

  if (result) {
    return (
      <PreviewChanges
        result={result}
        fileName={fileName}
        onCancel={() => {
          setResult(null);
          setFileName(null);
        }}
        onApplied={() => {
          setResult(null);
          setFileName(null);
          onApplied();
        }}
      />
    );
  }

  return (
    <Card>
      <CardContent className="p-6">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`border-2 border-dashed rounded-lg p-10 text-center transition-colors ${
            isDragging
              ? "border-primary bg-primary/5"
              : "border-muted-foreground/25 hover:border-muted-foreground/50"
          }`}
        >
          {isProcessing ? (
            <div className="space-y-2">
              <div className="animate-spin mx-auto h-8 w-8 border-2 border-primary border-t-transparent rounded-full" />
              <p className="text-sm text-muted-foreground">
                Processing {fileName}...
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="text-4xl">📄</div>
              <p className="text-sm font-medium">
                Drop a CSV file here, or click to browse
              </p>
              <p className="text-xs text-muted-foreground">
                Upload a partner showtime CSV to preview and apply changes
              </p>
              <label>
                <Button variant="outline" size="sm" asChild>
                  <span>Choose File</span>
                </Button>
                <input
                  type="file"
                  accept=".csv"
                  onChange={handleFileInput}
                  className="hidden"
                />
              </label>
            </div>
          )}
        </div>
        {error && (
          <p className="mt-3 text-sm text-destructive font-medium">{error}</p>
        )}
      </CardContent>
    </Card>
  );
}
