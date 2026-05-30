"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { api, getAuthToken, clearAuthToken } from "../utils/api";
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
  LogOut,
  User,
  RefreshCw,
  FileText,
  LayoutDashboard,
  CheckCircle,
  Database,
  ArrowLeft,
  Loader2
} from "lucide-react";

interface UserProfile {
  name: string;
  email: string;
  id: string;
}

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
  const router = useRouter();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [uploads, setUploads] = useState<UploadRecord[]>([]);
  const [activeUploadId, setActiveUploadId] = useState<string>("");
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [aiReport, setAiReport] = useState<string>("");
  const [showUploader, setShowUploader] = useState(false);
  const [loading, setLoading] = useState(true);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [pdfDownloading, setPdfDownloading] = useState(false);

  // Filters State
  const [selectedProduct, setSelectedProduct] = useState("");
  const [selectedRegion, setSelectedRegion] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const handleLogout = () => {
    clearAuthToken();
    router.push("/login");
  };

  // Fetch initial profile and uploads list
  useEffect(() => {
    const token = getAuthToken();
    if (!token) {
      router.push("/login");
      return;
    }

    const loadInitialData = async () => {
      try {
        const userProfile = await api.me();
        setUser(userProfile);

        const uploadRecords = await api.getUploads();
        setUploads(uploadRecords);

        if (uploadRecords.length > 0) {
          setActiveUploadId(uploadRecords[0].id);
        } else {
          setShowUploader(true);
        }
      } catch (err) {
        console.error("Failed to load dashboard metadata", err);
      } finally {
        setLoading(false);
      }
    };

    loadInitialData();
  }, [router]);

  // Load analytics and AI report for the active upload
  const loadDashboardData = useCallback(async (uploadId: string) => {
    if (!uploadId) return;
    setAnalyticsLoading(true);
    try {
      // 1. Fetch Analytics with current filters
      const analyticsRes = await api.getAnalytics({
        upload_id: uploadId,
        product: selectedProduct,
        region: selectedRegion,
        start_date: startDate,
        end_date: endDate,
      });
      setAnalytics(analyticsRes);

      // 2. Fetch or generate AI Insights
      const insightsRes = await api.getAIInsights(uploadId);
      setAiReport(insightsRes.summary);
    } catch (err) {
      console.error("Failed to load analytics dashboard", err);
    } finally {
      setAnalyticsLoading(false);
    }
  }, [selectedProduct, selectedRegion, startDate, endDate]);

  // Trigger data load when upload ID or filters change
  useEffect(() => {
    if (activeUploadId) {
      loadDashboardData(activeUploadId);
    }
  }, [activeUploadId, loadDashboardData]);

  const handleUploadSuccess = async (newUploadId: string) => {
    // Refresh uploads list
    try {
      const uploadRecords = await api.getUploads();
      setUploads(uploadRecords);
      setActiveUploadId(newUploadId);
      setShowUploader(false);
    } catch (err) {
      console.error("Failed to refresh uploads", err);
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

  // Render markdown tags simple style
  const renderMarkdown = (text: string) => {
    return text.split("\n").map((line, idx) => {
      if (line.startsWith("### ")) {
        return (
          <h4 key={idx} className="text-base font-bold text-white mt-4 mb-2 first:mt-0">
            {line.replace("### ", "")}
          </h4>
        );
      }
      if (line.startsWith("#### ")) {
        return (
          <h5 key={idx} className="text-sm font-semibold text-indigo-300 mt-3 mb-1">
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
      
      // Inline bold tags replace simple text
      const cleanLine = line.replace(/\*\*(.*?)\*\*/g, "$1");
      return (
        <p key={idx} className="text-sm text-slate-400 leading-relaxed my-1 min-h-[1em]">
          {cleanLine}
        </p>
      );
    });
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 text-white">
        <div className="text-center">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-slate-800 border-t-indigo-500 mx-auto mb-4" />
          <p className="text-sm text-slate-400 font-semibold">Bootstrapping PharmaLens AI Dashboard...</p>
        </div>
      </div>
    );
  }

  const activeFilename = uploads.find((u) => u.id === activeUploadId)?.filename || "active dataset";

  return (
    <div className="flex-1 bg-slate-950 text-slate-100 min-h-screen pb-12 relative overflow-x-hidden selection:bg-indigo-500/30 selection:text-white">
      {/* Background radial overlays */}
      <div className="absolute top-0 right-0 h-[500px] w-[500px] rounded-full bg-indigo-600/5 blur-3xl" />
      <div className="absolute bottom-0 left-0 h-[500px] w-[500px] rounded-full bg-teal-500/5 blur-3xl" />

      {/* Top Navbar */}
      <nav className="relative border-b border-white/10 bg-slate-950/70 backdrop-blur-md sticky top-0 z-30">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            {/* Logo */}
            <div className="flex items-center gap-2">
              <div className="rounded-xl bg-indigo-600 p-2 text-white shadow-lg shadow-indigo-600/30">
                <Database className="h-5 w-5" />
              </div>
              <span className="text-xl font-extrabold text-white tracking-tight">PharmaLens AI</span>
              <span className="hidden sm:inline bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                Sales Analyst MVP
              </span>
            </div>

            {/* Right Header items */}
            {user && (
              <div className="flex items-center gap-4">
                <div className="hidden md:flex items-center gap-2 rounded-xl bg-slate-900 border border-white/5 px-3 py-1.5 text-xs text-slate-300">
                  <User className="h-3.5 w-3.5 text-indigo-400" />
                  <span>{user.name}</span>
                </div>

                {uploads.length > 0 && (
                  <button
                    onClick={() => setShowUploader(!showUploader)}
                    className="flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white transition-all shadow-md shadow-indigo-600/25 active:scale-95"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>Upload CSV</span>
                  </button>
                )}

                <button
                  onClick={handleLogout}
                  className="rounded-xl border border-white/10 bg-slate-950 hover:bg-slate-900 p-2 text-slate-400 hover:text-white transition-all active:scale-95"
                  title="Logout"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </nav>

      {/* Main Dashboard Space */}
      <main className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mt-8 z-10">
        
        {/* Upload Overlay/Toggle View */}
        {showUploader ? (
          <div className="space-y-4">
            {uploads.length > 0 && (
              <button
                onClick={() => setShowUploader(false)}
                className="inline-flex items-center gap-2 text-xs font-semibold text-slate-400 hover:text-white transition-all"
              >
                <ArrowLeft className="h-4 w-4" /> Return to Active Dashboard
              </button>
            )}
            <UploadZone onUploadSuccess={handleUploadSuccess} />
          </div>
        ) : (
          <div className="space-y-8">
            {/* Header / Selector Controls */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold text-white flex items-center gap-2">
                  <LayoutDashboard className="h-6 w-6 text-indigo-400" /> Business Analytics Control
                </h1>
                <p className="text-sm text-slate-400 mt-1">
                  Reviewing pharmaceutical distribution statistics for file: <span className="font-semibold text-slate-300">{activeFilename}</span>
                </p>
              </div>

              {/* Dataset select box */}
              {uploads.length > 1 && (
                <div className="flex items-center gap-2.5">
                  <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Dataset:</span>
                  <select
                    value={activeUploadId}
                    onChange={(e) => setActiveUploadId(e.target.value)}
                    className="rounded-xl border border-white/10 bg-slate-900 px-4 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
                  >
                    {uploads.map((upload) => (
                      <option key={upload.id} value={upload.id}>
                        {upload.filename} ({new Date(upload.uploaded_at).toLocaleDateString()})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Analytics Dashboard Grid */}
            {analyticsLoading && !analytics ? (
              <div className="flex h-96 items-center justify-center">
                <Loader2 className="h-10 w-10 animate-spin text-indigo-500" />
              </div>
            ) : (
              analytics && (
                <div className="space-y-8">
                  {/* KPI Row */}
                  <div className="relative">
                    {analyticsLoading && (
                      <div className="absolute inset-0 bg-slate-950/20 backdrop-blur-[1px] z-20 rounded-2xl" />
                    )}
                    <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
                      <KPICard
                        title="Total Revenue"
                        value={`$${analytics.kpis.revenue.toLocaleString()}`}
                        icon={<DollarSign className="h-5 w-5" />}
                      />
                      <KPICard
                        title="Total Transactions"
                        value={analytics.kpis.orders.toLocaleString()}
                        icon={<ShoppingCart className="h-5 w-5" />}
                      />
                      <KPICard
                        title="Units Sold"
                        value={analytics.kpis.quantity_sold.toLocaleString()}
                        icon={<CheckCircle className="h-5 w-5" />}
                      />
                      <KPICard
                        title="MoM Growth Rate"
                        value={`${analytics.kpis.growth_rate > 0 ? "+" : ""}${analytics.kpis.growth_rate}%`}
                        change={analytics.kpis.growth_rate}
                        changeType={analytics.kpis.growth_rate > 0 ? "increase" : analytics.kpis.growth_rate < 0 ? "decrease" : "neutral"}
                        icon={<TrendingUp className="h-5 w-5" />}
                      />
                    </div>
                  </div>

                  {/* Split Panel: Left Visual Charts, Right Filters & Report */}
                  <div className="grid gap-6 lg:grid-cols-3">
                    
                    {/* Left Charts Columns */}
                    <div className="lg:col-span-2 space-y-6 relative">
                      {analyticsLoading && (
                        <div className="absolute inset-0 bg-slate-950/30 backdrop-blur-[2px] z-20 rounded-2xl flex items-center justify-center">
                          <div className="flex items-center gap-3 bg-slate-900/90 border border-white/10 px-5 py-3 rounded-2xl shadow-2xl">
                            <Loader2 className="h-5 w-5 animate-spin text-indigo-400" />
                            <span className="text-sm font-semibold text-white">Recalculating visual trends...</span>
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

                    {/* Right Filters, Insights & Chat */}
                    <div className="space-y-6">
                      
                      {/* Sidebar Filters */}
                      <div className="rounded-2xl border border-white/10 bg-slate-900/40 p-6 shadow-xl backdrop-blur-xl">
                        <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2 border-b border-white/5 pb-2.5">
                          <Filter className="h-4.5 w-4.5 text-indigo-400" /> Filters
                        </h3>
                        
                        <div className="space-y-4">
                          {/* Product select */}
                          <div>
                            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                              Product Name
                            </label>
                            <select
                              value={selectedProduct}
                              onChange={(e) => setSelectedProduct(e.target.value)}
                              className="w-full rounded-xl border border-white/10 bg-slate-950/40 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
                            >
                              <option value="">All Products</option>
                              {analytics.all_products.map((p) => (
                                <option key={p} value={p}>
                                  {p}
                                </option>
                              ))}
                            </select>
                          </div>

                          {/* Region select */}
                          <div>
                            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                              Region
                            </label>
                            <select
                              value={selectedRegion}
                              onChange={(e) => setSelectedRegion(e.target.value)}
                              className="w-full rounded-xl border border-white/10 bg-slate-950/40 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
                            >
                              <option value="">All Regions</option>
                              {analytics.all_regions.map((r) => (
                                <option key={r} value={r}>
                                  {r}
                                </option>
                              ))}
                            </select>
                          </div>

                          {/* Date Range selectors */}
                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                                Start Date
                              </label>
                              <div className="relative">
                                <input
                                  type="date"
                                  value={startDate}
                                  onChange={(e) => setStartDate(e.target.value)}
                                  className="w-full rounded-xl border border-white/10 bg-slate-950/40 px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
                                />
                              </div>
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                                End Date
                              </label>
                              <div className="relative">
                                <input
                                  type="date"
                                  value={endDate}
                                  onChange={(e) => setEndDate(e.target.value)}
                                  className="w-full rounded-xl border border-white/10 bg-slate-950/40 px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
                                />
                              </div>
                            </div>
                          </div>

                          {/* Apply & Clear buttons */}
                          {(selectedProduct || selectedRegion || startDate || endDate) && (
                            <div className="flex gap-2 justify-end pt-2">
                              <button
                                onClick={clearFilters}
                                className="text-xs font-semibold text-rose-400 hover:text-rose-300 hover:underline py-1.5 px-3 transition-all"
                              >
                                Clear Active Filters
                              </button>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* AI Executive Summary Card */}
                      <div className="rounded-2xl border border-white/10 bg-slate-900/40 p-6 shadow-xl backdrop-blur-xl flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between border-b border-white/5 pb-3 mb-4">
                            <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                              <FileText className="h-5 w-5 text-indigo-400" /> AI Sales Report
                            </h3>
                            <button
                              onClick={handleDownloadPDF}
                              disabled={pdfDownloading}
                              className="flex items-center gap-1 text-[11px] font-bold text-indigo-400 hover:text-indigo-300 disabled:opacity-50 transition-all border border-indigo-500/20 bg-indigo-500/5 px-2.5 py-1.5 rounded-lg active:scale-95"
                              title="Export PDF Report"
                            >
                              {pdfDownloading ? (
                                <Loader2 className="h-3 w-3 animate-spin" />
                              ) : (
                                <Download className="h-3 w-3" />
                              )}
                              <span>PDF Report</span>
                            </button>
                          </div>

                          <div className="space-y-4 max-h-[300px] overflow-y-auto pr-1">
                            {aiReport ? (
                              renderMarkdown(aiReport)
                            ) : (
                              <p className="text-sm text-slate-500 italic">Synthesizing sales metrics reports...</p>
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
