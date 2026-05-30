"use client";

import React from "react";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

interface RevenueTrend {
  month: string;
  revenue: number;
}

interface ProductRanking {
  product: string;
  revenue: number;
  quantity: number;
  percentage: number;
}

interface RegionRanking {
  region: string;
  revenue: number;
  percentage: number;
}

interface GrowthTrend {
  month: string;
  growth: number;
}

interface DashboardChartsProps {
  revenueTrend: RevenueTrend[];
  productRanking: ProductRanking[];
  regionRanking: RegionRanking[];
  growthTrend: GrowthTrend[];
}

const COLORS = [
  "#2563eb", // Deep Royal Blue
  "#3b82f6", // Bright Blue
  "#60a5fa", // Light Blue
  "#93c5fd", // Sky Blue
  "#475569", // Slate
  "#64748b", // Light Slate
  "#1e293b", // Dark Slate
];

export default function DashboardCharts({
  revenueTrend,
  productRanking,
  regionRanking,
  growthTrend,
}: DashboardChartsProps) {
  
  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(val);
  };

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3 shadow-md">
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{label}</p>
          <p className="text-sm font-bold text-white mt-1">
            {payload[0].name}: {typeof payload[0].value === "number" && payload[0].name.toLowerCase().includes("revenue") 
              ? formatCurrency(payload[0].value) 
              : typeof payload[0].value === "number" && payload[0].name.toLowerCase().includes("growth")
              ? `${payload[0].value.toFixed(2)}%`
              : payload[0].value}
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="grid gap-6 md:grid-cols-2">
      {/* 1. Revenue Trend (Area Chart) */}
      <div className="rounded-xl border border-slate-900 bg-slate-900/30 p-5 shadow-sm">
        <h3 className="text-xs font-bold text-white uppercase tracking-wider mb-4">Revenue Trend</h3>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={revenueTrend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" opacity={0.3} />
              <XAxis dataKey="month" stroke="#475569" fontSize={11} tickLine={false} />
              <YAxis 
                stroke="#475569" 
                fontSize={11} 
                tickLine={false} 
                tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} 
              />
              <Tooltip content={<CustomTooltip />} />
              <Area 
                type="monotone" 
                dataKey="revenue" 
                name="Revenue" 
                stroke="#3b82f6" 
                strokeWidth={2}
                fillOpacity={1} 
                fill="url(#colorRevenue)" 
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 2. Product Distribution (Bar Chart) */}
      <div className="rounded-xl border border-slate-900 bg-slate-900/30 p-5 shadow-sm">
        <h3 className="text-xs font-bold text-white uppercase tracking-wider mb-4">Product Distribution</h3>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={productRanking.slice(0, 7)} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" opacity={0.3} />
              <XAxis dataKey="product" stroke="#475569" fontSize={10} tickLine={false} />
              <YAxis 
                stroke="#475569" 
                fontSize={11} 
                tickLine={false} 
                tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`}
              />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="revenue" name="Revenue" fill="#3b82f6" radius={[4, 4, 0, 0]}>
                {productRanking.slice(0, 7).map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 3. Regional Share (Donut Chart) */}
      <div className="rounded-xl border border-slate-900 bg-slate-900/30 p-5 shadow-sm">
        <h3 className="text-xs font-bold text-white uppercase tracking-wider mb-4">Region Distribution</h3>
        <div className="flex h-72 w-full flex-col sm:flex-row items-center justify-center gap-4">
          <div className="h-56 w-56 flex-shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={regionRanking}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={3}
                  dataKey="revenue"
                  nameKey="region"
                >
                  {regionRanking.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  formatter={(value: any, name: any) => [formatCurrency(value), name]}
                  contentStyle={{ backgroundColor: "#020617", borderColor: "#1e293b", borderRadius: "8px", color: "#fff", fontSize: "12px" }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-col gap-2 overflow-y-auto max-h-56 w-full justify-center">
            {regionRanking.map((item, idx) => (
              <div key={item.region} className="flex items-center justify-between text-xs px-2">
                <div className="flex items-center gap-2">
                  <div className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: COLORS[idx % COLORS.length] }} />
                  <span className="font-semibold text-slate-300">{item.region}</span>
                </div>
                <span className="font-bold text-white">{item.percentage}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 4. Monthly Growth (Line Chart) */}
      <div className="rounded-xl border border-slate-900 bg-slate-900/30 p-5 shadow-sm">
        <h3 className="text-xs font-bold text-white uppercase tracking-wider mb-4">Monthly Growth Trends</h3>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={growthTrend} margin={{ top: 10, right: 15, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" opacity={0.3} />
              <XAxis dataKey="month" stroke="#475569" fontSize={11} tickLine={false} />
              <YAxis 
                stroke="#475569" 
                fontSize={11} 
                tickLine={false} 
                tickFormatter={(v) => `${v}%`} 
              />
              <Tooltip content={<CustomTooltip />} />
              <Legend verticalAlign="top" height={36} iconSize={8} wrapperStyle={{ fontSize: "10px", textTransform: "uppercase" }} />
              <Line 
                type="monotone" 
                dataKey="growth" 
                name="MoM Growth Rate" 
                stroke="#60a5fa" 
                strokeWidth={2} 
                activeDot={{ r: 6 }} 
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
