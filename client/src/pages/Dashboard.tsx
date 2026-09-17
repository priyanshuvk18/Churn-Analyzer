import { Layout } from "@/components/Layout";
import { useStats } from "@/hooks/use-stats";
import { StatsCard } from "@/components/StatsCard";
import { Users, AlertTriangle, TrendingDown, IndianRupee, PieChart as PieIcon, ShieldAlert } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, PieChart, Pie, Cell, Legend } from "recharts";
import { Skeleton } from "@/components/ui/skeleton";
import { RiskBadge } from "@/components/RiskBadge";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { AiAssistant } from "@/components/AiAssistant";
import { FinancialImpactSimulator } from "@/components/FinancialImpactSimulator";
import { motion } from "framer-motion";

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1
    }
  }
};

const item = {
  hidden: { y: 20, opacity: 0 },
  show: { y: 0, opacity: 1 }
};

export default function Dashboard() {
  const { data: stats, isLoading } = useStats();

  if (isLoading) {
    return (
      <Layout>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-32 rounded-xl" />)}
        </div>
        <Skeleton className="h-96 rounded-xl mb-6" />
        <Skeleton className="h-64 rounded-xl" />
      </Layout>
    );
  }

  if (!stats) return null;

  const segmentData = stats.segments.length > 0 ? stats.segments : [
    { name: 'Regular', value: 10 },
    { name: 'VIP', value: 5 }
  ];

  const alertCustomers = stats.recentPredictions.filter(c => c.riskLevel === 'High' || c.alertLevel === 'Critical');

  return (
    <Layout>
      <motion.div
        variants={container}
        initial="hidden"
        animate="show"
        className="space-y-8"
      >
        <motion.div variants={item} className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-4xl font-extrabold tracking-tight text-foreground sm:text-5xl">
              Analytics Overview
            </h1>
            <p className="text-xl text-muted-foreground mt-2">
              Churn cost, segmentation & early warning system
            </p>
          </div>
          <div className="flex gap-3">
            <Link href="/predict">
              <Button className="h-11 px-6 text-base font-medium transition-all hover:scale-105 active:scale-95 shadow-xl shadow-primary/20">
                New Prediction
              </Button>
            </Link>
          </div>
        </motion.div>

        {/* Stats Grid */}
        <motion.div variants={container} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <motion.div variants={item}>
            <StatsCard
              title="Total Customers"
              value={stats.totalCustomers}
              icon={Users}
              description="Active customer base"
            />
          </motion.div>
          <motion.div variants={item}>
            <StatsCard
              title="Revenue at Risk"
              value={`₹${stats.revenueAtRisk.toLocaleString()}`}
              icon={TrendingDown}
              trend="down"
              trendValue="Monthly"
            />
          </motion.div>
          <motion.div variants={item}>
            <StatsCard
              title="Total Churn Cost"
              value={`₹${stats.totalChurnCost.toLocaleString()}`}
              icon={IndianRupee}
              className="border-orange-100 bg-orange-50/10"
              description="Est. annual loss impact"
            />
          </motion.div>
          <motion.div variants={item}>
            <StatsCard
              title="Active Alerts"
              value={alertCustomers.length}
              icon={ShieldAlert}
              className="border-red-100 bg-red-50/10"
              description="Critical risk cases"
            />
          </motion.div>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Customer Segments Chart */}
          <motion.div variants={item} className="lg:col-span-2">
            <Card className="h-full border-border/50 shadow-sm hover:shadow-md transition-shadow duration-300">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-xl">
                  <PieIcon className="w-5 h-5 text-primary" /> Customer Segmentation
                </CardTitle>
                <CardDescription>Value-based groupings and risk distribution</CardDescription>
              </CardHeader>
              <CardContent className="h-[400px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={segmentData}
                      cx="50%"
                      cy="50%"
                      innerRadius={80}
                      outerRadius={120}
                      paddingAngle={5}
                      dataKey="value"
                      stroke="none"
                    >
                      {segmentData.map((entry: any, index: number) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        borderRadius: '16px',
                        border: 'none',
                        boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)',
                        padding: '12px'
                      }}
                    />
                    <Legend verticalAlign="bottom" height={36} />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </motion.div>

          {/* Early Warning Alerts */}
          <motion.div variants={item}>
            <Card className="h-full border-red-100 shadow-sm hover:shadow-md transition-shadow duration-300 overflow-hidden">
              <CardHeader className="bg-red-50/50 border-b border-red-100">
                <CardTitle className="text-red-800 flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 animate-pulse" /> Early Warnings
                </CardTitle>
                <CardDescription className="text-red-600/70">Highest churn probability detected</CardDescription>
              </CardHeader>
              <CardContent className="pt-6">
                <div className="space-y-4">
                  {alertCustomers.length > 0 ? (
                    alertCustomers.slice(0, 5).map((customer, idx) => (
                      <motion.div
                        initial={{ x: 20, opacity: 0 }}
                        animate={{ x: 0, opacity: 1 }}
                        transition={{ delay: 0.5 + (idx * 0.1) }}
                        key={customer.id}
                        className="p-4 rounded-xl bg-white border border-red-50 flex items-center justify-between shadow-sm hover:border-red-200 transition-colors group"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-full bg-red-100 text-red-700 flex items-center justify-center text-sm font-bold ring-4 ring-red-50 group-hover:scale-110 transition-transform">
                            #{customer.id}
                          </div>
                          <div>
                            <p className="text-sm font-bold text-slate-900 group-hover:text-red-700 transition-colors">{customer.segment || 'Customer'}</p>
                            <p className="text-xs text-red-600 font-medium">₹{customer.monthlyCharges}/mo @ Risk</p>
                          </div>
                        </div>
                        <RiskBadge level={customer.riskLevel as any || "High"} />
                      </motion.div>
                    ))
                  ) : (
                    <div className="text-center py-12 text-muted-foreground italic text-sm">
                      <ShieldAlert className="w-12 h-12 mx-auto mb-4 opacity-20" />
                      No critical alerts at this time.
                    </div>
                  )}
                </div>
                {alertCustomers.length > 0 && (
                  <Button variant="ghost" className="w-full mt-6 text-sm text-red-700 hover:text-red-800 hover:bg-red-50 group" asChild>
                    <Link href="/data" className="flex items-center justify-center gap-2">
                      Review All High Risk
                    </Link>
                  </Button>
                )}
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Financial Impact Simulator - New Section */}
        <motion.div variants={item}>
          <FinancialImpactSimulator stats={stats} />
        </motion.div>
      </motion.div>
      <AiAssistant context={stats} />
    </Layout>
  );
}
