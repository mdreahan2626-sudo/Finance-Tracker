"use client";

import React, { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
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
import {
  TrendingUp,
  PieChart as PieIcon,
  BarChart3,
  LineChart as LineIcon,
  Sparkles,
  ArrowUpRight,
  ArrowDownRight,
  Wallet,
} from "lucide-react";

const DEMO_TRENDS = [
  { month: "Jan", income: 4200, expense: 2100, savings: 2100 },
  { month: "Feb", income: 4500, expense: 2300, savings: 2200 },
  { month: "Mar", income: 4800, expense: 1900, savings: 2900 },
  { month: "Apr", income: 5100, expense: 2400, savings: 2700 },
  { month: "May", income: 5600, expense: 2200, savings: 3400 },
  { month: "Jun", income: 6200, expense: 2600, savings: 3600 },
];

const DEMO_CATEGORIES = [
  { name: "Housing & Rent", value: 1200, color: "#3b82f6" },
  { name: "Food & Dining", value: 540, color: "#10b981" },
  { name: "Shopping", value: 380, color: "#f59e0b" },
  { name: "Utilities & Bills", value: 290, color: "#8b5cf6" },
  { name: "Entertainment", value: 190, color: "#ec4899" },
];

const CATEGORY_COLORS = [
  "#10b981",
  "#3b82f6",
  "#8b5cf6",
  "#f59e0b",
  "#ec4899",
  "#06b6d4",
  "#f43f5e",
];

const formatMoney = (value) =>
  `$${Number(value || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const formatShortMoney = (value) => {
  const num = Number(value || 0);
  if (Math.abs(num) >= 1000) return `$${(num / 1000).toFixed(1)}k`;
  return `$${Math.round(num)}`;
};

const formatCategoryName = (cat) =>
  String(cat || "Other")
    .replace(/[-_]/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-2xl border border-slate-700/80 bg-slate-950/95 px-4 py-3 shadow-2xl backdrop-blur-xl">
      {label && (
        <p className="mb-1.5 text-xs font-bold uppercase tracking-wider text-slate-400">
          {label}
        </p>
      )}
      <div className="space-y-1">
        {payload.map((entry, idx) => (
          <div key={idx} className="flex items-center justify-between gap-4 text-xs">
            <span className="flex items-center gap-2 text-slate-300">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: entry.color || entry.payload?.color }}
              />
              {entry.name}
            </span>
            <span className="font-bold text-white">{formatMoney(entry.value)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function AnalyticsShowcase({ transactions = null }) {
  const [activeTab, setActiveTab] = useState("area");

  const isLive = Array.isArray(transactions) && transactions.length > 0;

  const { trends, categories, avgIncome, incomeDelta, topCategory, totalExpense, latestMonth, latestSavings } =
    useMemo(() => {
      if (!isLive) {
        return {
          trends: DEMO_TRENDS,
          categories: DEMO_CATEGORIES,
          avgIncome: 5233,
          incomeDelta: 12.4,
          topCategory: { name: "Housing & Rent", value: 1200, color: "#3b82f6", pct: 46 },
          totalExpense: 2600,
          latestMonth: "June",
          latestSavings: 3600,
        };
      }

      const now = new Date();
      const buckets = [];
      for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        buckets.push({
          key: `${d.getFullYear()}-${d.getMonth()}`,
          month: d.toLocaleDateString("en-US", { month: "short" }),
          fullMonth: d.toLocaleDateString("en-US", { month: "long" }),
          income: 0,
          expense: 0,
          savings: 0,
        });
      }

      const bucketMap = Object.fromEntries(buckets.map((b) => [b.key, b]));
      const catTotals = {};
      let expSum = 0;

      for (const tx of transactions) {
        const d = new Date(tx.date);
        const amt = Number(tx.amount || 0);
        const key = `${d.getFullYear()}-${d.getMonth()}`;
        if (bucketMap[key]) {
          if (tx.type === "INCOME") bucketMap[key].income += amt;
          else bucketMap[key].expense += amt;
        }
        if (tx.type === "EXPENSE") {
          const name = formatCategoryName(tx.category);
          catTotals[name] = (catTotals[name] || 0) + amt;
          expSum += amt;
        }
      }

      const computedTrends = buckets.map((b) => ({
        month: b.month,
        income: Number(b.income.toFixed(2)),
        expense: Number(b.expense.toFixed(2)),
        savings: Number((b.income - b.expense).toFixed(2)),
      }));

      const activeMonths = computedTrends.filter((t) => t.income > 0);
      const averageIncome =
        activeMonths.length > 0
          ? activeMonths.reduce((s, t) => s + t.income, 0) / activeMonths.length
          : 0;

      const prevIncome = computedTrends[computedTrends.length - 2]?.income || 0;
      const currIncome = computedTrends[computedTrends.length - 1]?.income || 0;
      const delta = prevIncome > 0 ? ((currIncome - prevIncome) / prevIncome) * 100 : null;

      const sortedCats = Object.entries(catTotals)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6)
        .map(([name, value], idx) => ({
          name,
          value: Number(value.toFixed(2)),
          color: CATEGORY_COLORS[idx % CATEGORY_COLORS.length],
          pct: expSum > 0 ? Math.round((value / expSum) * 100) : 0,
        }));

      const lastBucket = buckets[buckets.length - 1];

      return {
        trends: computedTrends,
        categories: sortedCats,
        avgIncome: averageIncome,
        incomeDelta: delta,
        topCategory: sortedCats[0] || null,
        totalExpense: expSum,
        latestMonth: lastBucket.fullMonth,
        latestSavings: lastBucket.income - lastBucket.expense,
      };
    }, [isLive, transactions]);

  const tabs = [
    { id: "area", label: "Trends", icon: LineIcon },
    { id: "bar", label: "Income vs Expense", icon: BarChart3 },
    { id: "pie", label: "Breakdown", icon: PieIcon },
  ];

  const annualYield = latestSavings > 0 ? Math.round(latestSavings * 0.05) : 0;

  return (
    <div className="w-full">
      <Card className="relative overflow-hidden rounded-3xl border border-slate-700/60 bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-slate-100 shadow-2xl shadow-slate-900/25">
        {/* Ambient Glow Orbs */}
        <div className="pointer-events-none absolute -top-24 -left-24 h-72 w-72 rounded-full bg-emerald-500/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 right-10 h-80 w-80 rounded-full bg-blue-500/15 blur-3xl" />

        <CardHeader className="relative z-10 flex flex-col gap-4 border-b border-white/10 p-6 sm:p-7 md:flex-row md:items-center md:justify-between">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
              <TrendingUp className="h-3.5 w-3.5" />
              {isLive ? "Live Interactive Analytics" : "Interactive Analytics"}
            </div>
            <CardTitle className="pt-1 text-2xl font-black tracking-tight text-white sm:text-3xl">
              Visual Cash Flow Insights
            </CardTitle>
            <CardDescription className="text-sm text-slate-300/80">
              {isLive
                ? "Real-time 6-month analytics engine tracking your income, spending, and savings velocity."
                : "Real-time analytics engine categorizing your spending, savings growth, and financial targets."}
            </CardDescription>
          </div>

          <div className="flex flex-wrap gap-2 rounded-2xl border border-white/10 bg-slate-950/60 p-1.5 backdrop-blur-md">
            {tabs.map(({ id, label, icon: Icon }) => {
              const active = activeTab === id;
              return (
                <Button
                  key={id}
                  size="sm"
                  variant="ghost"
                  onClick={() => setActiveTab(id)}
                  className={`rounded-xl px-3.5 text-xs font-bold transition-all duration-200 ${
                    active
                      ? "bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 shadow-lg shadow-emerald-500/25 hover:from-emerald-400 hover:to-teal-400"
                      : "text-slate-300 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <Icon className="mr-1.5 h-3.5 w-3.5" />
                  {label}
                </Button>
              );
            })}
          </div>
        </CardHeader>

        <CardContent className="relative z-10 p-6 sm:p-7">
          <div className="grid grid-cols-1 items-center gap-7 lg:grid-cols-12">
            {/* Chart Panel */}
            <div className="h-[340px] w-full rounded-2xl border border-white/10 bg-slate-950/45 p-4 backdrop-blur-md sm:h-[380px] lg:col-span-8">
              {activeTab === "pie" && categories.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center text-slate-400">
                  <PieIcon className="mb-2 h-8 w-8 text-slate-500" />
                  <p className="text-sm font-semibold text-slate-300">No expense data yet</p>
                  <p className="text-xs text-slate-500">
                    Add an expense transaction to unlock your category breakdown.
                  </p>
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  {activeTab === "area" ? (
                    <AreaChart data={trends} margin={{ top: 16, right: 16, left: -8, bottom: 0 }}>
                      <defs>
                        <linearGradient id="insightIncome" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.5} />
                          <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.02} />
                        </linearGradient>
                        <linearGradient id="insightSavings" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#10b981" stopOpacity={0.5} />
                          <stop offset="95%" stopColor="#10b981" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="4 4" stroke="#334155" opacity={0.45} vertical={false} />
                      <XAxis dataKey="month" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                      <YAxis
                        stroke="#94a3b8"
                        fontSize={12}
                        tickLine={false}
                        axisLine={false}
                        tickFormatter={formatShortMoney}
                      />
                      <Tooltip content={<CustomTooltip />} />
                      <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
                      <Area
                        type="monotone"
                        dataKey="income"
                        name="Monthly Income"
                        stroke="#60a5fa"
                        strokeWidth={3}
                        fill="url(#insightIncome)"
                        activeDot={{ r: 6, strokeWidth: 0, fill: "#60a5fa" }}
                      />
                      <Area
                        type="monotone"
                        dataKey="savings"
                        name="Net Savings"
                        stroke="#34d399"
                        strokeWidth={3}
                        fill="url(#insightSavings)"
                        activeDot={{ r: 6, strokeWidth: 0, fill: "#34d399" }}
                      />
                    </AreaChart>
                  ) : activeTab === "bar" ? (
                    <BarChart data={trends} margin={{ top: 16, right: 16, left: -8, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="4 4" stroke="#334155" opacity={0.45} vertical={false} />
                      <XAxis dataKey="month" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                      <YAxis
                        stroke="#94a3b8"
                        fontSize={12}
                        tickLine={false}
                        axisLine={false}
                        tickFormatter={formatShortMoney}
                      />
                      <Tooltip content={<CustomTooltip />} />
                      <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
                      <Bar dataKey="income" name="Income" fill="#3b82f6" radius={[8, 8, 0, 0]} maxBarSize={36} />
                      <Bar dataKey="expense" name="Expense" fill="#f43f5e" radius={[8, 8, 0, 0]} maxBarSize={36} />
                    </BarChart>
                  ) : (
                    <PieChart>
                      <Tooltip content={<CustomTooltip />} />
                      <Pie
                        data={categories}
                        cx="50%"
                        cy="48%"
                        innerRadius={68}
                        outerRadius={114}
                        paddingAngle={4}
                        dataKey="value"
                        stroke="rgba(15,23,42,0.8)"
                        strokeWidth={2}
                      >
                        {categories.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Legend wrapperStyle={{ fontSize: "12px" }} />
                    </PieChart>
                  )}
                </ResponsiveContainer>
              )}
            </div>

            {/* Right KPI Cards */}
            <div className="space-y-4 lg:col-span-4">
              {/* Average Monthly Income */}
              <div className="rounded-2xl border border-white/10 bg-slate-950/65 p-5 backdrop-blur-md transition-all hover:border-blue-400/40">
                <div className="mb-2 flex items-center justify-between gap-2 text-xs text-slate-400">
                  <span className="flex items-center gap-1.5 font-medium">
                    <Wallet className="h-3.5 w-3.5 text-blue-400" />
                    Average Monthly Income
                  </span>
                  {incomeDelta !== null && (
                    <Badge
                      className={`border text-[10px] font-bold ${
                        incomeDelta >= 0
                          ? "border-blue-400/30 bg-blue-500/15 text-blue-300"
                          : "border-rose-400/30 bg-rose-500/15 text-rose-300"
                      }`}
                    >
                      {incomeDelta >= 0 ? (
                        <ArrowUpRight className="mr-0.5 h-3 w-3" />
                      ) : (
                        <ArrowDownRight className="mr-0.5 h-3 w-3" />
                      )}
                      {incomeDelta >= 0 ? "+" : ""}
                      {incomeDelta.toFixed(1)}%
                    </Badge>
                  )}
                </div>
                <div className="text-3xl font-black tracking-tight text-white">
                  {formatMoney(avgIncome)}
                </div>
              </div>

              {/* Highest Spending Category */}
              <div className="rounded-2xl border border-white/10 bg-slate-950/65 p-5 backdrop-blur-md transition-all hover:border-emerald-400/40">
                <div className="mb-2 flex items-center justify-between text-xs text-slate-400">
                  <span className="font-medium">Highest Spending Category</span>
                  {topCategory && (
                    <span className="font-bold text-emerald-400">
                      {topCategory.pct}% of spend
                    </span>
                  )}
                </div>
                {topCategory ? (
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-lg font-extrabold text-white">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: topCategory.color }}
                      />
                      {topCategory.name}
                    </span>
                    <span className="text-sm font-semibold text-slate-300">
                      {formatMoney(topCategory.value)}
                    </span>
                  </div>
                ) : (
                  <div className="text-sm font-semibold text-slate-400">
                    No expenses logged yet
                  </div>
                )}
              </div>

              {/* AI Recommendation */}
              <div className="rounded-2xl border border-emerald-400/30 bg-gradient-to-br from-emerald-500/15 via-teal-500/10 to-blue-500/15 p-5 backdrop-blur-md">
                <div className="mb-1.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-300">
                  <Sparkles className="h-3.5 w-3.5" />
                  AI Recommendation
                </div>
                {latestSavings > 0 ? (
                  <p className="text-xs leading-relaxed text-slate-200">
                    You saved <strong className="text-white">{formatMoney(latestSavings)}</strong> in{" "}
                    {latestMonth}! Moving this into a high-yield savings account (5% APY) could earn
                    an estimated <strong className="text-emerald-300">${annualYield}/yr</strong> in interest.
                  </p>
                ) : topCategory ? (
                  <p className="text-xs leading-relaxed text-slate-200">
                    Your top expense is <strong className="text-white">{topCategory.name}</strong> (
                    {topCategory.pct}% of {formatMoney(totalExpense)} total spend). Trimming 15% could
                    free up{" "}
                    <strong className="text-emerald-300">
                      {formatMoney(topCategory.value * 0.15)}
                    </strong>{" "}
                    toward savings.
                  </p>
                ) : (
                  <p className="text-xs leading-relaxed text-slate-200">
                    Log your first income and expense transactions to unlock personalized savings
                    forecasts and spending tips.
                  </p>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
