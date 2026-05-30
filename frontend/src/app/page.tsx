"use client";

import React, { useState, useEffect, useCallback } from "react";
import { api } from "../utils/api";
import KPICard from "../components/KPICard";
import DashboardCharts from "../components/DashboardCharts";
import UploadZone from "../components/UploadZone";
import ChatAnalyst from "../components/ChatAnalyst";
import {
  DollarSign,
  ShoppingCart,
  TrendingUp,
  BarChart2,
  Calendar,
  Filter,
  Upload,
  Download,
  Database,
  ArrowLeft,
  Loader2,
  Sparkles,
  FileText,
  Clock,
  Layers,
  MapPin,
  CheckCircle,
  Package
} from "lucide-react";

interface UploadRecord {
  id: string;
  filename: string;
  uploaded_at: string;
}

interface AnalyticsData {
  kpis: {
    revenue: number;
    orders: number;
    quantity_sold: number;
    avg_order_value: number;
    growth_rate: number;
  };
  products: any[];
  regions: any[];
  trends: any[];
  all_products: string[];
  all_regions: string[];
}

export default function Dashboard() {
  const [uploads, setUploads] = useState<UploadRecord[]>([]);
  const [activeUploadId, setActiveUploadId] = useState<string>("");
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [aiReport, setAiReport] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [pdfDownloading, setPdfDownloading] = useState(false);

  // Filters State
  const [selectedProduct, setSelectedProduct] = useState("");
  const [selectedRegion, setSelectedRegion] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  // Load previous uploads on mount
  useEffect(() => {
    const initApp = async () => {
      try {
        // Retrieve last upload ID from localStorage or URL query params
        const queryParams = new URLSearchParams(window.location.search);
        const queryUploadId = queryParams.get("upload_id");
        const storedUploadId = localStorage.getItem("pharmalens_active_upload_id");
        
        const uploadRecords = await api.getUploads();
        setUploads(uploadRecords);

        const targetId = queryUploadId || storedUploadId;
        if (targetId && uploadRecords.some((u: any) => u.id === targetId)) {
          setActiveUploadId(targetId);
        } else if (uploadRecords.length > 0) {
          setActiveUploadId(uploadRecords[0].id);
        }
      } catch (err) {
        console.error("Failed to fetch sessions.", err);
      } finally {
        setLoading(false);
      }
    };
    initApp();
  }, []);

  // Update localStorage and query params when activeUploadId changes
  useEffect(() => {
    if (activeUploadId) {
      localStorage.setItem("pharmalens_active_upload_id", activeUploadId);
      const url = new URL(window.location.href);
      url.searchParams.set("upload_id", activeUploadId);
      window.history.replaceState({}, "", url.toString());
    } else {
      localStorage.removeItem("pharmalens_active_upload_id");
      const url = new URL(window.location.href);
      url.searchParams.delete("upload_id");
      window.history.replaceState({}, "", url.toString());
    }
  }, [activeUploadId]);

  // Load analytics and AI report for the active upload
  const loadDashboardData = useCallback(async (uploadId: string) => {
    if (!uploadId) return;
    setAnalyticsLoading(true);
    try {
      const analyticsRes = await api.getAnalytics({
        upload_id: uploadId,
        product: selectedProduct,
        region: selectedRegion,
        start_date: startDate,
        end_date: endDate,
      });
      setAnalytics(analyticsRes);

      // Fetch or generate AI Insights
      const insightsRes = await api.getAIInsights(uploadId);
      setAiReport(insightsRes.summary);
    } catch (err) {
      console.error("Failed to load analytics dashboard data.", err);
    } finally {
      setAnalyticsLoading(false);
    }
  }, [selectedProduct, selectedRegion, startDate, endDate]);

  // Trigger data load when upload ID or filters change
  useEffect(() => {
    if (activeUploadId) {
      loadDashboardData(activeUploadId);
    } else {
      setAnalytics(null);
      setAiReport("");
    }
  }, [activeUploadId, loadDashboardData]);

  const handleUploadSuccess = async (newUploadId: string) => {
    try {
      const uploadRecords = await api.getUploads();
      setUploads(uploadRecords);
      setActiveUploadId(newUploadId);
    } catch (err) {
      console.error("Failed to refresh upload sessions list.", err);
    }
  };

  const handleDownloadPDF = async () => {
    if (!activeUploadId || pdfDownloading) return;
    setPdfDownloading(true);
    try {
      await api.downloadPDFReport(activeUploadId);
    } catch (err) {
      alert("Failed to export PDF report. Please verify backend is running.");
    } finally {
      setPdfDownloading(false);
    }
  };

  const clearFilters = () => {
    setSelectedProduct("");
    setSelectedRegion("");
    setStartDate("");
    setEndDate("");
  };

  const handleResetSession = () => {
    setActiveUploadId("");
    setAnalytics(null);
    setAiReport("");
    clearFilters();
  };

  // Render markdown tags simple style
  const renderMarkdown = (text: string) => {
    return text.split("\n").map((line, idx) => {
      if (line.startsWith("### ")) {
        return (
          <h4 key={idx} className="text-sm font-semibold text-slate-100 mt-4 mb-2 first:mt-0 uppercase tracking-wider text-xs">
            {line.replace("### ", "")}
          </h4>
        );
      }
      if (line.startsWith("#### ")) {
        return (
          <h5 key={idx} className="text-xs font-semibold text-blue-400 mt-3 mb-1">
            {line.replace("#### ", "")}
          </h5>
        );
      }
      if (line.startsWith("* ") || line.startsWith("- ")) {
        return (
          <li key={idx} className="ml-4 list-disc text-sm text-slate-300 my-1">
            {line.slice(2).replace(/\*\*(.*?)\*\*/g, "$1")}
          </li>
        );
      }
      
      const cleanLine = line.replace(/\*\*(.*?)\*\*/g, "$1");
      return (
        <p key={idx} className="text-sm text-slate-400 leading-relaxed my-1.5 min-h-[1em]">
          {cleanLine}
        </p>
      );
    });
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 text-slate-100">
        <div className="text-center">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-slate-800 border-t-blue-500 mx-auto mb-4" />
          <p className="text-xs text-slate-500 font-medium">Synthesizing platform workspace...</p>
        </div>
      </div>
    );
  }

  const activeFilename = uploads.find((u) => u.id === activeUploadId)?.filename || "sales_ledger.csv";
  
  // Extract top items from analytics for the KPIs
  const topProduct = analytics?.products?.[0]?.product || "N/A";
  const topProductRev = analytics?.products?.[0]?.revenue ? `$${analytics.products[0].revenue.toLocaleString()}` : "";
  const topRegion = analytics?.regions?.[0]?.region || "N/A";
  const topRegionRev = analytics?.regions?.[0]?.revenue ? `$${analytics.regions[0].revenue.toLocaleString()}` : "";

  return (
    <div className="flex-1 bg-slate-950 text-slate-200 min-h-screen pb-16 selection:bg-blue-500/20 selection:text-white font-sans antialiased">
      {/* Stripe-like Top Navigation Header */}
      <header className="border-b border-slate-900 bg-slate-950/80 backdrop-blur-md sticky top-0 z-30">
        <div className="mx-auto max-w-[1400px] px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-blue-600 p-1.5 text-white shadow-sm shadow-blue-500/20">
              <Database className="h-4.5 w-4.5" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-lg font-bold text-white tracking-tight">PharmaLens AI</span>
              <span className="text-[11px] font-medium text-slate-500 border-l border-slate-800 pl-2">
                Sales Intelligence MVP
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {activeUploadId && (
              <button
                onClick={handleResetSession}
                className="flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg border border-slate-800 hover:border-slate-700 bg-slate-950 text-slate-300 hover:text-white transition-all active:scale-[0.98]"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>Upload Different File</span>
              </button>
            )}
            <a
              href="/sample_sales.csv"
              download
              className="text-[11px] font-semibold px-3 py-2 rounded-lg border border-slate-900 bg-slate-900 hover:bg-slate-800/80 text-slate-300 hover:text-white transition-all"
            >
              Download Sample CSV
            </a>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="mx-auto max-w-[1400px] px-6 mt-8">
        
        {/* Upload State / Empty State */}
        {!activeUploadId ? (
          <div className="max-w-2xl mx-auto py-16 space-y-8">
            <div className="text-center space-y-2">
              <h1 className="text-3xl font-extrabold text-white tracking-tight">
                AI-Powered Sales Intelligence
              </h1>
              <p className="text-sm text-slate-400 max-w-md mx-auto">
                Instantly turn your raw pharmaceutical sales billing spreadsheets into interactive analytics dashboards, executive AI summaries, and reports.
              </p>
            </div>

            <UploadZone onUploadSuccess={handleUploadSuccess} />

            {/* List of recent sessions to quickly reload */}
            {uploads.length > 0 && (
              <div className="rounded-xl border border-slate-900 bg-slate-900/20 p-5 space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  <Clock className="h-3.5 w-3.5" />
                  <span>Previous Upload Sessions</span>
                </div>
                <div className="divide-y divide-slate-900 overflow-hidden rounded-lg border border-slate-900 bg-slate-950/40">
                  {uploads.slice(0, 5).map((upload) => (
                    <button
                      key={upload.id}
                      onClick={() => setActiveUploadId(upload.id)}
                      className="w-full flex items-center justify-between p-3.5 text-left text-xs text-slate-300 hover:bg-slate-900/60 hover:text-white transition-all group"
                    >
                      <span className="font-medium truncate max-w-[300px] group-hover:text-blue-400">
                        {upload.filename}
                      </span>
                      <span className="text-[10px] text-slate-500 font-mono">
                        {new Date(upload.uploaded_at).toLocaleString([], { dateStyle: "short", timeStyle: "short" })}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          /* Dashboard State */
          <div className="space-y-8 animate-in fade-in duration-300">
            
            {/* Control & Selector Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-900 pb-6">
              <div>
                <span className="text-xs text-slate-500 font-semibold tracking-wide uppercase">Active Workspace</span>
                <h1 className="text-2xl font-bold text-white mt-0.5 truncate max-w-lg">
                  {activeFilename}
                </h1>
              </div>

              {/* Quick switch select */}
              {uploads.length > 1 && (
                <div className="flex items-center gap-3 bg-slate-900/30 border border-slate-900 rounded-xl px-3.5 py-1.5 self-start">
                  <span className="text-[11px] text-slate-500 font-semibold uppercase tracking-wider">Session:</span>
                  <select
                    value={activeUploadId}
                    onChange={(e) => setActiveUploadId(e.target.value)}
                    className="bg-transparent border-0 text-xs text-slate-200 focus:outline-none focus:ring-0 font-medium cursor-pointer"
                  >
                    {uploads.map((upload) => (
                      <option key={upload.id} value={upload.id} className="bg-slate-950 text-slate-200">
                        {upload.filename.slice(0, 20)} ({new Date(upload.uploaded_at).toLocaleDateString()})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Loading Cover for active state changes */}
            {analyticsLoading && !analytics ? (
              <div className="flex h-96 items-center justify-center">
                <div className="text-center space-y-2">
                  <Loader2 className="h-8 w-8 animate-spin text-blue-500 mx-auto" />
                  <p className="text-xs text-slate-500">Querying analytics databases...</p>
                </div>
              </div>
            ) : (
              analytics && (
                <div className="space-y-8">
                  {/* KPI Row (Stripe Dashboard Style) */}
                  <div className="grid gap-5 grid-cols-2 lg:grid-cols-5 relative">
                    {analyticsLoading && (
                      <div className="absolute inset-0 bg-slate-950/20 backdrop-blur-[1px] z-10 rounded-xl" />
                    )}
                    <KPICard
                      title="Total Revenue"
                      value={`$${analytics.kpis.revenue.toLocaleString(undefined, { maximumFractionDigits: 0 })}`}
                      icon={<DollarSign className="h-4 w-4" />}
                    />
                    <KPICard
                      title="Transactions"
                      value={analytics.kpis.orders.toLocaleString()}
                      icon={<ShoppingCart className="h-4 w-4" />}
                    />
                    <KPICard
                      title="Top Product"
                      value={topProduct}
                      subtitle={topProductRev ? `Sales: ${topProductRev}` : undefined}
                      icon={<Package className="h-4 w-4" />}
                    />
                    <KPICard
                      title="Top Region"
                      value={topRegion}
                      subtitle={topRegionRev ? `Sales: ${topRegionRev}` : undefined}
                      icon={<MapPin className="h-4 w-4" />}
                    />
                    <KPICard
                      title="MoM Growth Rate"
                      value={`${analytics.kpis.growth_rate > 0 ? "+" : ""}${analytics.kpis.growth_rate}%`}
                      change={analytics.kpis.growth_rate}
                      changeType={analytics.kpis.growth_rate > 0 ? "increase" : analytics.kpis.growth_rate < 0 ? "decrease" : "neutral"}
                      icon={<TrendingUp className="h-4 w-4" />}
                    />
                  </div>

                  {/* Split Panel */}
                  <div className="grid gap-6 lg:grid-cols-3">
                    
                    {/* Left: Charts Columns */}
                    <div className="lg:col-span-2 space-y-6 relative">
                      {analyticsLoading && (
                        <div className="absolute inset-0 bg-slate-950/40 backdrop-blur-[2px] z-10 rounded-2xl flex items-center justify-center">
                          <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 px-4 py-2.5 rounded-xl shadow-lg">
                            <Loader2 className="h-4 w-4 animate-spin text-blue-400" />
                            <span className="text-xs font-semibold text-slate-200">Filtering ledger database...</span>
                          </div>
                        </div>
                      )}
                      
                      <DashboardCharts
                        revenueTrend={analytics.trends}
                        productRanking={analytics.products}
                        regionRanking={analytics.regions}
                        growthTrend={analytics.trends}
                      />
                    </div>

                    {/* Right: Filters, Insights & Chat */}
                    <div className="space-y-6">
                      
                      {/* Sidebar Filters */}
                      <div className="rounded-xl border border-slate-900 bg-slate-900/30 p-5 shadow-sm">
                        <h3 className="text-xs font-bold text-white uppercase tracking-wider mb-4 flex items-center gap-2 border-b border-slate-900 pb-3">
                          <Filter className="h-3.5 w-3.5 text-blue-400" /> Filter Dataset
                        </h3>
                        
                        <div className="space-y-4">
                          <div>
                            <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                              Product Name
                            </label>
                            <select
                              value={selectedProduct}
                              onChange={(e) => setSelectedProduct(e.target.value)}
                              className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-slate-200 focus:border-blue-500 focus:outline-none transition-all"
                            >
                              <option value="">All Products</option>
                              {analytics.all_products.map((p) => (
                                <option key={p} value={p}>
                                  {p}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                              Region
                            </label>
                            <select
                              value={selectedRegion}
                              onChange={(e) => setSelectedRegion(e.target.value)}
                              className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-slate-200 focus:border-blue-500 focus:outline-none transition-all"
                            >
                              <option value="">All Regions</option>
                              {analytics.all_regions.map((r) => (
                                <option key={r} value={r}>
                                  {r}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                                Start Date
                              </label>
                              <input
                                type="date"
                                value={startDate}
                                onChange={(e) => setStartDate(e.target.value)}
                                className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-[11px] text-slate-200 focus:border-blue-500 focus:outline-none transition-all"
                              />
                            </div>
                            <div>
                              <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                                End Date
                              </label>
                              <input
                                type="date"
                                value={endDate}
                                onChange={(e) => setEndDate(e.target.value)}
                                className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-[11px] text-slate-200 focus:border-blue-500 focus:outline-none transition-all"
                              />
                            </div>
                          </div>

                          {(selectedProduct || selectedRegion || startDate || endDate) && (
                            <div className="flex justify-end pt-1">
                              <button
                                onClick={clearFilters}
                                className="text-[10px] font-semibold text-rose-400 hover:text-rose-300 transition-all hover:underline"
                              >
                                Reset Filters
                              </button>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* AI Executive Summary Card */}
                      <div className="rounded-xl border border-slate-900 bg-slate-900/30 p-5 shadow-sm flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between border-b border-slate-900 pb-3 mb-4">
                            <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                              <FileText className="h-4 w-4 text-blue-400" /> AI Executive Summary
                            </h3>
                            <button
                              onClick={handleDownloadPDF}
                              disabled={pdfDownloading}
                              className="flex items-center gap-1.5 text-[10px] font-bold text-blue-400 hover:text-blue-300 disabled:opacity-50 transition-all border border-blue-500/10 bg-blue-500/5 px-2.5 py-1.5 rounded-lg active:scale-[0.98]"
                              title="Export PDF Report"
                            >
                              {pdfDownloading ? (
                                <Loader2 className="h-3 w-3 animate-spin" />
                              ) : (
                                <Download className="h-3 w-3" />
                              )}
                              <span>Download PDF</span>
                            </button>
                          </div>

                          <div className="space-y-4 max-h-[300px] overflow-y-auto pr-1 text-slate-300">
                            {aiReport ? (
                              renderMarkdown(aiReport)
                            ) : (
                              <div className="flex items-center justify-center py-10">
                                <Loader2 className="h-5 w-5 animate-spin text-slate-600 mr-2" />
                                <span className="text-xs text-slate-500 italic">Synthesizing executive summary...</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* AI Chat Analyst Panel */}
                      <ChatAnalyst uploadId={activeUploadId} />

                    </div>

                  </div>
                </div>
              )
            )}

          </div>
        )}

      </main>
    </div>
  );
}
