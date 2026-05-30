"use client";

import React, { useState, useRef } from "react";
import { api } from "../utils/api";
import { UploadCloud, CheckCircle2, AlertTriangle, XCircle, ArrowRight } from "lucide-react";

interface ValidationError {
  row: number;
  column: string;
  value: string;
  error: string;
}

interface ValidationReport {
  filename: string;
  total_rows: number;
  valid_rows: number;
  invalid_rows: number;
  errors: ValidationError[];
  upload_id?: string;
}

interface UploadZoneProps {
  onUploadSuccess: (uploadId: string) => void;
}

export default function UploadZone({ onUploadSuccess }: UploadZoneProps) {
  const [dragActive, setDragActive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState<ValidationReport | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      await processFile(file);
    }
  };

  const handleChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      await processFile(file);
    }
  };

  const triggerInput = () => {
    inputRef.current?.click();
  };

  const processFile = async (file: File) => {
    if (!file.name.endsWith(".csv")) {
      setUploadError("Invalid file type. Please upload a CSV file (.csv).");
      setReport(null);
      return;
    }

    if (file.size > 20 * 1024 * 1024) {
      setUploadError("File too large. Maximum supported size is 20 MB.");
      setReport(null);
      return;
    }

    setLoading(true);
    setUploadError(null);
    setReport(null);

    try {
      const response = await api.uploadCSV(file);
      setReport(response);
      
      // If we have valid rows and no errors, auto-apply or prompt
      if (response.valid_rows > 0 && response.invalid_rows === 0 && response.upload_id) {
        // Automatically trigger load for 100% clean files
        onUploadSuccess(response.upload_id);
      }
    } catch (err: any) {
      setUploadError(err.message || "Failed to process the CSV file.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full rounded-2xl border border-white/10 bg-slate-900/40 p-6 shadow-xl backdrop-blur-xl">
      <h3 className="text-xl font-bold text-white mb-2">Upload Sales Dataset</h3>
      <p className="text-sm text-slate-400 mb-6">
        Upload your pharmaceutical billing log in CSV format. Max size 20MB. Requires: Date, Product, Quantity, Revenue, Region.
      </p>

      {/* Upload Drag Area */}
      {!loading && !report && (
        <div
          onDragEnter={handleDrag}
          onDragOver={handleDrag}
          onDragLeave={handleDrag}
          onDrop={handleDrop}
          onClick={triggerInput}
          className={`flex flex-col items-center justify-center border-2 border-dashed rounded-xl p-10 cursor-pointer transition-all duration-300 ${
            dragActive
              ? "border-indigo-500 bg-indigo-500/10 scale-[0.99]"
              : "border-slate-700 bg-slate-950/20 hover:border-slate-500 hover:bg-slate-950/40"
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            className="hidden"
            accept=".csv"
            onChange={handleChange}
          />
          <UploadCloud className="h-12 w-12 text-slate-400 mb-4 animate-pulse" />
          <p className="text-base font-semibold text-slate-200">
            Drag and drop your file here, or <span className="text-indigo-400 underline">browse</span>
          </p>
          <p className="text-xs text-slate-500 mt-2">Only CSV files are supported</p>
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div className="flex flex-col items-center justify-center p-12 bg-slate-950/20 border border-white/5 rounded-xl">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-700 border-t-indigo-500 mb-4" />
          <p className="text-sm font-medium text-slate-300">Parsing sales ledger & validating rows...</p>
          <p className="text-xs text-slate-500 mt-1">This might take a few seconds depending on record volume</p>
        </div>
      )}

      {/* Error Message */}
      {uploadError && (
        <div className="mt-4 flex items-start gap-3 rounded-xl border border-rose-500/20 bg-rose-500/10 p-4 text-rose-300">
          <XCircle className="h-5 w-5 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold">Upload Error</p>
            <p className="text-xs mt-0.5">{uploadError}</p>
          </div>
        </div>
      )}

      {/* Validation Report */}
      {report && (
        <div className="space-y-6">
          {/* Summary KPIs */}
          <div className="grid grid-cols-3 gap-4">
            <div className="rounded-xl border border-white/5 bg-slate-950/30 p-4 text-center">
              <span className="text-xs text-slate-500 block">Total Checked</span>
              <span className="text-2xl font-bold text-white mt-1 block">{report.total_rows}</span>
            </div>
            <div className="rounded-xl border border-emerald-500/10 bg-emerald-500/5 p-4 text-center">
              <span className="text-xs text-emerald-500 block font-medium">Valid Rows</span>
              <span className="text-2xl font-bold text-emerald-400 mt-1 block">{report.valid_rows}</span>
            </div>
            <div className={`rounded-xl p-4 text-center ${
              report.invalid_rows > 0
                ? "border-rose-500/10 bg-rose-500/5 text-rose-400"
                : "border-slate-500/10 bg-slate-950/30 text-slate-400"
            }`}>
              <span className="text-xs block">Invalid Rows</span>
              <span className="text-2xl font-bold mt-1 block">{report.invalid_rows}</span>
            </div>
          </div>

          {/* Validation Messages */}
          {report.invalid_rows === 0 ? (
            <div className="flex items-center gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-emerald-300">
              <CheckCircle2 className="h-5 w-5" />
              <p className="text-sm font-semibold">Dataset validation passed successfully! Loading dashboard.</p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-start gap-3 rounded-xl border border-amber-500/20 bg-amber-500/10 p-4 text-amber-300">
                <AlertTriangle className="h-5 w-5 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-sm font-semibold">Validation Alerts ({report.invalid_rows} anomalies flagged)</p>
                  <p className="text-xs mt-0.5">
                    {report.valid_rows > 0
                      ? "Some rows failed validation checks. The backend will parse the valid rows, but you should review the issues below."
                      : "No valid rows found in the CSV. The file cannot be processed. Please check file columns and data ranges."}
                  </p>
                </div>
              </div>

              {/* Validation Errors Table */}
              {report.errors.length > 0 && (
                <div className="overflow-hidden rounded-xl border border-white/5 bg-slate-950/40">
                  <div className="max-h-60 overflow-y-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead className="bg-slate-950 text-slate-400 sticky top-0 font-semibold border-b border-white/5">
                        <tr>
                          <th className="p-3">Row</th>
                          <th className="p-3">Column</th>
                          <th className="p-3">Value</th>
                          <th className="p-3">Error Explanation</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5 text-slate-300">
                        {report.errors.map((err, i) => (
                          <tr key={i} className="hover:bg-slate-900/50">
                            <td className="p-3 font-semibold text-indigo-400">{err.row}</td>
                            <td className="p-3 font-medium">{err.column}</td>
                            <td className="p-3 max-w-[120px] truncate text-slate-400" title={err.value}>
                              {err.value || <em className="text-slate-600">empty</em>}
                            </td>
                            <td className="p-3 text-rose-300">{err.error}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex gap-4 justify-end mt-4">
            <button
              onClick={() => {
                setReport(null);
                setUploadError(null);
              }}
              className="px-4 py-2 border border-slate-700 hover:border-slate-500 rounded-lg text-slate-300 hover:text-white text-sm font-semibold transition-all"
            >
              Upload Another
            </button>
            {report.valid_rows > 0 && report.upload_id && (
              <button
                onClick={() => onUploadSuccess(report.upload_id!)}
                className="flex items-center gap-2 px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-sm font-semibold shadow-lg shadow-indigo-600/30 transition-all hover:scale-[1.02]"
              >
                Apply Data & Go to Dashboard <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
