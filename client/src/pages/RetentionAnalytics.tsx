import { Layout } from "@/components/Layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { TrendingUp, IndianRupee, Target, Award, Mail, Zap, Users, Loader2 } from "lucide-react";
import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { apiUrl } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface TacticStats {
    id: number;
    name: string;
    category: string;
    totalApplications: number;
    successfulApplications: number;
    successRate: number;
    totalCost: number;
    totalRevenueRetained: number;
    roi: number;
}

const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899"];

export default function RetentionAnalytics() {
    const { toast } = useToast();
    const [stats, setStats] = useState<TacticStats[]>([]);
    const [summary, setSummary] = useState<any>({});
    const [loading, setLoading] = useState(true);

    // Advanced Features State
    const [emailDialogOpen, setEmailDialogOpen] = useState(false);
    const [abTestDialogOpen, setAbTestDialogOpen] = useState(false);
    const [autoApplyLoading, setAutoApplyLoading] = useState(false);

    // Email Campaign State
    const [emailSegment, setEmailSegment] = useState("High Risk");
    const [emailSubject, setEmailSubject] = useState("Special Offer Just for You!");
    const [sendingEmail, setSendingEmail] = useState(false);

    // A/B Test State
    const [abName, setAbName] = useState("");
    const [tacticA, setTacticA] = useState<string>("");
    const [tacticB, setTacticB] = useState<string>("");
    const [creatingAB, setCreatingAB] = useState(false);

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const res = await fetch(apiUrl("/api/retention/success-rates"), {
                credentials: "include",
            });
            const data = await res.json();
            setStats(data.tactics || []);
            setSummary(data.summary || {});
        } catch (error) {
            console.error("Failed to fetch retention stats:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleAutoApply = async () => {
        setAutoApplyLoading(true);
        try {
            const res = await fetch(apiUrl("/api/automation/bulk-auto-apply"), {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify({ confidenceThreshold: 0.85 })
            });

            if (res.ok) {
                toast({
                    title: "Auto-Apply Complete",
                    description: "Successfully processed high-risk customers.",
                });
                fetchData(); // Refresh stats
            } else {
                throw new Error("Failed to auto-apply");
            }
        } catch (error) {
            toast({
                variant: "destructive",
                title: "Error",
                description: "Could not auto-apply tactics. Please try again.",
            });
        } finally {
            setAutoApplyLoading(false);
        }
    };

    const handleSendEmail = async () => {
        setSendingEmail(true);
        // Simulate sending emails (mock delay)
        setTimeout(() => {
            setSendingEmail(false);
            setEmailDialogOpen(false);
            toast({
                title: "Campaign Launched! 🚀",
                description: `Sent "${emailSubject}" to ${emailSegment} customers.`,
            });
        }, 1500);
    };

    const handleCreateABTest = async () => {
        if (!tacticA || !tacticB || !abName) {
            toast({
                variant: "destructive",
                title: "Missing Information",
                description: "Please select two tactics and provide a test name.",
            });
            return;
        }

        setCreatingAB(true);
        try {
            const res = await fetch(apiUrl("/api/automation/ab-test/create"), {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify({
                    name: abName,
                    description: `Comparing Tactic ${tacticA} vs ${tacticB}`,
                    tacticAId: parseInt(tacticA),
                    tacticBId: parseInt(tacticB),
                    durationDays: 30
                })
            });

            if (res.ok) {
                toast({
                    title: "A/B Test Started",
                    description: `Now comparing two retention strategies.`,
                });
                setAbTestDialogOpen(false);
            } else {
                throw new Error("Failed to create test");
            }
        } catch (error) {
            toast({
                variant: "destructive",
                title: "Error",
                description: "Could not start A/B test.",
            });
        } finally {
            setCreatingAB(false);
        }
    };
    if (loading) {
        return (
            <Layout>
                <div className="flex items-center justify-center min-h-screen">
                    <div className="text-center">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
                        <p className="text-muted-foreground">Loading analytics...</p>
                    </div>
                </div>
            </Layout>
        );
    }

    // Prepare chart data
    const successRateData = (stats || []).map(t => ({
        name: t.name?.substring(0, 20) || 'Unknown',
        successRate: t.successRate || 0,
        applications: t.totalApplications || 0,
    }));

    const roiData = (stats || [])
        .filter(t => (t.roi || 0) > 0)
        .sort((a, b) => (b.roi || 0) - (a.roi || 0))
        .slice(0, 5)
        .map(t => ({
            name: t.name?.substring(0, 20) || 'Unknown',
            roi: t.roi || 0,
        }));

    const categoryData = (stats || []).reduce((acc: any[], tactic) => {
        const existing = acc.find(item => item.name === tactic.category);
        if (existing) {
            existing.value += tactic.totalApplications;
        } else {
            acc.push({ name: tactic.category, value: tactic.totalApplications });
        }
        return acc;
    }, []);

    const totalRevenue = (stats || []).reduce((sum, t) => sum + (t.totalRevenueRetained || 0), 0);
    const totalCost = (stats || []).reduce((sum, t) => sum + (t.totalCost || 0), 0);
    const netProfit = totalRevenue - totalCost;
    const overallROI = totalCost > 0 ? ((netProfit / totalCost) * 100) : 0;

    return (
        <Layout>
            <div className="p-8 space-y-8 animate-in fade-in duration-500">
                {/* Header Section */}
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-4xl font-black tracking-tight text-slate-900">
                            Retention Analytics Dashboard
                        </h1>
                        <p className="text-lg text-slate-600 mt-2">
                            Track tactic effectiveness, ROI, and optimization opportunities
                        </p>
                    </div>
                    <div className="flex gap-2">
                        <Button variant="outline" onClick={fetchData}>
                            Refresh Data
                        </Button>
                    </div>
                </div>

                {/* Summary Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    <Card className="bg-gradient-to-br from-blue-50 to-white border-blue-100 shadow-sm hover:shadow-md transition-all">
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium text-blue-900 flex items-center gap-2">
                                <Target className="w-4 h-4" />
                                Total Applications
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-3xl font-black text-blue-600">
                                {summary?.totalApplications || 0}
                            </div>
                            <p className="text-xs text-gray-500 mt-1">
                                Across {stats.length} tactics
                            </p>
                        </CardContent>
                    </Card>

                    <Card className="bg-gradient-to-br from-green-50 to-white border-green-100 shadow-sm hover:shadow-md transition-all">
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium text-green-900 flex items-center gap-2">
                                <Award className="w-4 h-4" />
                                Success Rate
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-3xl font-black text-green-600">
                                {summary?.overallSuccessRate?.toFixed(1) || 0}%
                            </div>
                            <p className="text-xs text-gray-500 mt-1">
                                Overall effectiveness
                            </p>
                        </CardContent>
                    </Card>

                    <Card className="bg-gradient-to-br from-purple-50 to-white border-purple-100 shadow-sm hover:shadow-md transition-all">
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium text-purple-900 flex items-center gap-2">
                                <IndianRupee className="w-4 h-4" />
                                Revenue Retained
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-3xl font-black text-purple-600">
                                ₹{(Number(summary?.totalRevenueRetained || 0) / 1000).toFixed(1)}K
                            </div>
                            <p className="text-xs text-gray-500 mt-1">
                                Total saved revenue
                            </p>
                        </CardContent>
                    </Card>

                    <Card className="bg-gradient-to-br from-orange-50 to-white border-orange-100 shadow-sm hover:shadow-md transition-all">
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium text-orange-900 flex items-center gap-2">
                                <TrendingUp className="w-4 h-4" />
                                Overall ROI
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-3xl font-black text-orange-600">
                                {overallROI.toFixed(0)}%
                            </div>
                            <p className="text-xs text-gray-500 mt-1">
                                Return on investment
                            </p>
                        </CardContent>
                    </Card>
                </div>

                {/* Charts Row */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Success Rate Chart */}
                    <Card>
                        <CardHeader>
                            <CardTitle>Success Rate by Tactic</CardTitle>
                            <CardDescription>Percentage of successful applications</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="h-[300px]">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={successRateData}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                                        <XAxis
                                            dataKey="name"
                                            angle={-45}
                                            textAnchor="end"
                                            height={100}
                                            style={{ fontSize: '11px' }}
                                        />
                                        <YAxis domain={[0, 100]} />
                                        <Tooltip />
                                        <Bar dataKey="successRate" fill="#10b981" name="Success Rate %" />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        </CardContent>
                    </Card>

                    {/* ROI Chart */}
                    <Card>
                        <CardHeader>
                            <CardTitle>Top 5 Tactics by ROI</CardTitle>
                            <CardDescription>Return on investment comparison</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="h-[300px]">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={roiData} layout="vertical">
                                        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                                        <XAxis type="number" />
                                        <YAxis dataKey="name" type="category" width={150} style={{ fontSize: '11px' }} />
                                        <Tooltip />
                                        <Bar dataKey="roi" fill="#3b82f6" name="ROI %" />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Category Distribution */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>Applications by Category</CardTitle>
                            <CardDescription>Distribution of tactic types used</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="h-[300px]">
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie
                                            data={categoryData}
                                            cx="50%"
                                            cy="50%"
                                            labelLine={false}
                                            label={({ name, percent }) => `${name}: ${((percent ?? 0) * 100).toFixed(0)}%`}
                                            outerRadius={100}
                                            fill="#8884d8"
                                            dataKey="value"
                                        >
                                            {categoryData.map((entry, index) => (
                                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                            ))}
                                        </Pie>
                                        <Tooltip />
                                    </PieChart>
                                </ResponsiveContainer>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Detailed Table */}
                    <Card>
                        <CardHeader>
                            <CardTitle>Tactic Performance Details</CardTitle>
                            <CardDescription>Comprehensive metrics for all tactics</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="max-h-[300px] overflow-y-auto">
                                <table className="w-full text-sm">
                                    <thead className="sticky top-0 bg-white border-b">
                                        <tr className="text-left">
                                            <th className="p-2">Tactic</th>
                                            <th className="p-2">Apps</th>
                                            <th className="p-2">Success</th>
                                            <th className="p-2">ROI</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {(stats || []).map((tactic) => (
                                            <tr key={tactic.id} className="border-b hover:bg-gray-50">
                                                <td className="p-2 font-medium">{tactic.name?.substring(0, 25) || 'Unknown'}</td>
                                                <td className="p-2">{tactic.totalApplications || 0}</td>
                                                <td className="p-2">
                                                    <Badge variant={(tactic.successRate || 0) > 70 ? "default" : "secondary"}>
                                                        {(tactic.successRate || 0).toFixed(0)}%
                                                    </Badge>
                                                </td>
                                                <td className="p-2 text-green-600 font-bold">
                                                    {(tactic.roi || 0) > 0 ? `${(tactic.roi || 0).toFixed(0)}%` : "N/A"}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Action Buttons & Features */}
                <Card className="bg-gradient-to-r from-blue-50 to-purple-50 border-blue-200 shadow-md">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Zap className="w-5 h-5 text-blue-600" />
                            Advanced Features
                        </CardTitle>
                        <CardDescription>
                            Automation and optimization tools
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-wrap gap-4">
                        {/* Email Campaign Button */}
                        <Button className="gap-2 shadow-sm" onClick={() => setEmailDialogOpen(true)}>
                            <Mail className="w-4 h-4" />
                            Send Email Campaign
                        </Button>

                        {/* A/B Test Button */}
                        <Button variant="outline" className="gap-2 shadow-sm bg-white" onClick={() => setAbTestDialogOpen(true)}>
                            <Target className="w-4 h-4" />
                            Start A/B Test
                        </Button>

                        {/* Auto-Apply Button */}
                        <Dialog>
                            <DialogTrigger asChild>
                                <Button variant="outline" className="gap-2 shadow-sm bg-white">
                                    <Users className="w-4 h-4" />
                                    Auto-Apply Best Tactics
                                </Button>
                            </DialogTrigger>
                            <DialogContent>
                                <DialogHeader>
                                    <DialogTitle>Confirm Auto-Apply</DialogTitle>
                                    <DialogDescription>
                                        This will automatically apply the best-performing retention tactics to all High Risk customers with &gt;85% confidence.
                                    </DialogDescription>
                                </DialogHeader>
                                <DialogFooter>
                                    <Button onClick={handleAutoApply} disabled={autoApplyLoading}>
                                        {autoApplyLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                        Confirm & Apply
                                    </Button>
                                </DialogFooter>
                            </DialogContent>
                        </Dialog>
                    </CardContent>
                </Card>

                {/* Email Campaign Dialog */}
                <Dialog open={emailDialogOpen} onOpenChange={setEmailDialogOpen}>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Send Retention Email Campaign</DialogTitle>
                            <DialogDescription>Target specific customer segments with personalized offers.</DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4 py-4">
                            <div className="space-y-2">
                                <Label htmlFor="email-segment">Target Segment</Label>
                                <Select value={emailSegment} onValueChange={setEmailSegment}>
                                    <SelectTrigger id="email-segment">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="High Risk">High Risk Customers</SelectItem>
                                        <SelectItem value="Medium Risk">Medium Risk Customers</SelectItem>
                                        <SelectItem value="All Customers">All Customers</SelectItem>
                                        <SelectItem value="Churned">Recently Churned</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="email-subject">Campaign Subject</Label>
                                <Input
                                    id="email-subject"
                                    name="email-subject"
                                    value={emailSubject}
                                    onChange={(e) => setEmailSubject(e.target.value)}
                                    placeholder="Enter email subject line"
                                />
                            </div>
                        </div>
                        <DialogFooter>
                            <Button variant="outline" onClick={() => setEmailDialogOpen(false)}>Cancel</Button>
                            <Button onClick={handleSendEmail} disabled={sendingEmail}>
                                {sendingEmail && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Launch Campaign
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>

                {/* A/B Test Dialog */}
                <Dialog open={abTestDialogOpen} onOpenChange={setAbTestDialogOpen}>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Start A/B Test</DialogTitle>
                            <DialogDescription>Compare two retention tactics to find the most effective strategy.</DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4 py-4">
                            <div className="space-y-2">
                                <Label htmlFor="ab-test-name">Test Name</Label>
                                <Input
                                    id="ab-test-name"
                                    name="ab-test-name"
                                    placeholder="e.g. Discount vs Upgrade 2025"
                                    value={abName}
                                    onChange={(e) => setAbName(e.target.value)}
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="tactic-a">Tactic A (Control)</Label>
                                    <Select value={tacticA} onValueChange={setTacticA}>
                                        <SelectTrigger id="tactic-a">
                                            <SelectValue placeholder="Select tactic" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {stats.map(t => (
                                                <SelectItem key={`a-${t.id}`} value={t.id.toString()}>{t.name}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="tactic-b">Tactic B (Variant)</Label>
                                    <Select value={tacticB} onValueChange={setTacticB}>
                                        <SelectTrigger id="tactic-b">
                                            <SelectValue placeholder="Select tactic" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {stats.map(t => (
                                                <SelectItem key={`b-${t.id}`} value={t.id.toString()}>{t.name}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                        </div>
                        <DialogFooter>
                            <Button variant="outline" onClick={() => setAbTestDialogOpen(false)}>Cancel</Button>
                            <Button onClick={handleCreateABTest} disabled={creatingAB}>
                                {creatingAB && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Start Test
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>

            </div>
        </Layout>
    );
}
