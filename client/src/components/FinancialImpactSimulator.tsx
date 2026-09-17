import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, IndianRupee, Users, Target, ArrowUpRight, ArrowDownRight, Calculator } from "lucide-react";
import { Label } from "@/components/ui/label";
import { useState } from "react";
import { motion } from "framer-motion";

interface FinancialImpactSimulatorProps {
    stats: {
        totalCustomers: number;
        churnRate: number;
        highRiskCount: number;
        revenueAtRisk: number;
        totalChurnCost: number;
    };
}

export function FinancialImpactSimulator({ stats }: FinancialImpactSimulatorProps) {
    const [retentionImprovement, setRetentionImprovement] = useState(10);

    // Financial constants (industry averages)
    const CUSTOMER_ACQUISITION_COST = 300; // Average CAC
    const RETENTION_COST_PER_CUSTOMER = 75; // Cost to retain a customer
    const AVERAGE_CUSTOMER_LIFETIME_VALUE = 2400; // 2 years at average spend

    // Calculate current metrics
    const currentChurnedCustomers = Math.round((stats.churnRate / 100) * stats.totalCustomers);
    const currentRevenueLoss = stats.totalChurnCost || (currentChurnedCustomers * AVERAGE_CUSTOMER_LIFETIME_VALUE);
    const currentAcquisitionCost = currentChurnedCustomers * CUSTOMER_ACQUISITION_COST;

    // Calculate improved metrics
    const improvedChurnRate = stats.churnRate * (1 - retentionImprovement / 100);
    const improvedChurnedCustomers = Math.round((improvedChurnRate / 100) * stats.totalCustomers);
    const customersRetained = currentChurnedCustomers - improvedChurnedCustomers;

    // ROI Calculation
    const retentionInvestment = customersRetained * RETENTION_COST_PER_CUSTOMER;
    const savedRevenue = customersRetained * AVERAGE_CUSTOMER_LIFETIME_VALUE;
    const savedAcquisitionCost = customersRetained * CUSTOMER_ACQUISITION_COST;
    const totalSavings = savedRevenue + savedAcquisitionCost;
    const netProfit = totalSavings - retentionInvestment;
    const roi = retentionInvestment > 0 ? (netProfit / retentionInvestment) * 100 : 0;

    return (
        <div className="space-y-6">
            {/* Current Financial Impact */}
            <Card className="border-red-200 bg-gradient-to-br from-red-50 to-orange-50">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <IndianRupee className="w-5 h-5 text-red-600" />
                        Current Financial Impact
                    </CardTitle>
                    <CardDescription>Annual cost of customer churn</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="p-4 bg-white rounded-xl border border-red-200">
                            <div className="flex items-center gap-2 mb-1">
                                <ArrowDownRight className="w-4 h-4 text-red-500" />
                                <p className="text-xs font-bold uppercase text-gray-500">Revenue Loss</p>
                            </div>
                            <p className="text-2xl font-black text-red-600">
                                ₹{currentRevenueLoss.toLocaleString()}
                            </p>
                            <p className="text-xs text-gray-600 mt-1">
                                {currentChurnedCustomers} customers churned
                            </p>
                        </div>

                        <div className="p-4 bg-white rounded-xl border border-orange-200">
                            <div className="flex items-center gap-2 mb-1">
                                <Users className="w-4 h-4 text-orange-500" />
                                <p className="text-xs font-bold uppercase text-gray-500">Acquisition Cost</p>
                            </div>
                            <p className="text-2xl font-black text-orange-600">
                                ₹{currentAcquisitionCost.toLocaleString()}
                            </p>
                            <p className="text-xs text-gray-600 mt-1">
                                To replace churned customers
                            </p>
                        </div>

                        <div className="p-4 bg-white rounded-xl border border-red-300">
                            <div className="flex items-center gap-2 mb-1">
                                <Calculator className="w-4 h-4 text-red-600" />
                                <p className="text-xs font-bold uppercase text-gray-500">Total Impact</p>
                            </div>
                            <p className="text-2xl font-black text-red-700">
                                ₹{(currentRevenueLoss + currentAcquisitionCost).toLocaleString()}
                            </p>
                            <p className="text-xs text-gray-600 mt-1">
                                Annual financial burden
                            </p>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Retention vs Acquisition Cost Comparison */}
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Target className="w-5 h-5 text-blue-600" />
                        Retention vs Acquisition Economics
                    </CardTitle>
                    <CardDescription>Why retention is more profitable than acquisition</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="p-6 bg-green-50 rounded-xl border-2 border-green-200 relative overflow-hidden">
                            <div className="absolute top-0 right-0 w-20 h-20 bg-green-100 rounded-bl-full opacity-50"></div>
                            <Badge className="mb-3 bg-green-600">Retention Strategy</Badge>
                            <div className="space-y-3">
                                <div>
                                    <p className="text-xs text-gray-600 mb-1">Cost per Customer</p>
                                    <p className="text-3xl font-black text-green-600">₹{RETENTION_COST_PER_CUSTOMER}</p>
                                </div>
                                <div className="pt-3 border-t border-green-200">
                                    <p className="text-xs font-semibold text-gray-700 mb-2">Includes:</p>
                                    <ul className="text-xs text-gray-600 space-y-1">
                                        <li>• Loyalty programs & incentives</li>
                                        <li>• Customer success outreach</li>
                                        <li>• Support & service improvements</li>
                                    </ul>
                                </div>
                            </div>
                        </div>

                        <div className="p-6 bg-red-50 rounded-xl border-2 border-red-200 relative overflow-hidden">
                            <div className="absolute top-0 right-0 w-20 h-20 bg-red-100 rounded-bl-full opacity-50"></div>
                            <Badge className="mb-3 bg-red-600">Acquisition Strategy</Badge>
                            <div className="space-y-3">
                                <div>
                                    <p className="text-xs text-gray-600 mb-1">Cost per Customer</p>
                                    <p className="text-3xl font-black text-red-600">₹{CUSTOMER_ACQUISITION_COST}</p>
                                </div>
                                <div className="pt-3 border-t border-red-200">
                                    <p className="text-xs font-semibold text-gray-700 mb-2">Includes:</p>
                                    <ul className="text-xs text-gray-600 space-y-1">
                                        <li>• Marketing & advertising spend</li>
                                        <li>• Sales team commissions</li>
                                        <li>• Onboarding & setup costs</li>
                                    </ul>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-xl">
                        <div className="flex items-start gap-3">
                            <TrendingUp className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                            <div>
                                <p className="text-sm font-bold text-blue-900">The Bottom Line</p>
                                <p className="text-xs text-blue-800 mt-1">
                                    Retention is <span className="font-black">{((CUSTOMER_ACQUISITION_COST / RETENTION_COST_PER_CUSTOMER) * 100).toFixed(0)}% cheaper</span> than acquisition.
                                    For every rupee spent on retention, you save ₹{((CUSTOMER_ACQUISITION_COST / RETENTION_COST_PER_CUSTOMER) - 1).toFixed(2)} compared to acquiring a new customer.
                                </p>
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Interactive Simulator */}
            <Card className="border-purple-200 bg-gradient-to-br from-purple-50 to-blue-50">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Calculator className="w-5 h-5 text-purple-600" />
                        What If Simulator
                    </CardTitle>
                    <CardDescription>
                        See the financial impact of improving your retention rate
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    {/* Slider Control */}
                    <div className="space-y-4">
                        <div className="flex items-center justify-between">
                            <Label htmlFor="retention-improvement-slider" className="text-sm font-semibold text-gray-700">
                                Retention Improvement
                            </Label>
                            <Badge variant="outline" className="text-lg font-bold px-3 py-1">
                                {retentionImprovement}%
                            </Badge>
                        </div>
                        <Slider
                            id="retention-improvement-slider"
                            value={[retentionImprovement]}
                            onValueChange={(value) => setRetentionImprovement(value[0])}
                            min={5}
                            max={50}
                            step={5}
                            className="w-full"
                        />
                        <div className="flex justify-between text-xs text-gray-500">
                            <span>5%</span>
                            <span>25%</span>
                            <span>50%</span>
                        </div>
                    </div>

                    {/* Results */}
                    <motion.div
                        key={retentionImprovement}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="grid grid-cols-1 md:grid-cols-2 gap-4"
                    >
                        <div className="col-span-2 p-4 bg-white rounded-xl border-2 border-purple-300">
                            <div className="flex items-center justify-between mb-2">
                                <p className="text-xs font-bold uppercase text-gray-500">Customers Retained</p>
                                <ArrowUpRight className="w-4 h-4 text-green-500" />
                            </div>
                            <p className="text-4xl font-black text-purple-600 mb-1">
                                {customersRetained}
                            </p>
                            <p className="text-xs text-gray-600">
                                Churn rate reduced from {stats.churnRate.toFixed(1)}% to {improvedChurnRate.toFixed(1)}%
                            </p>
                        </div>

                        <div className="p-4 bg-white rounded-xl border border-green-200">
                            <p className="text-xs font-bold uppercase text-gray-500 mb-2">Saved Revenue</p>
                            <p className="text-2xl font-black text-green-600">
                                ₹{savedRevenue.toLocaleString()}
                            </p>
                        </div>

                        <div className="p-4 bg-white rounded-xl border border-blue-200">
                            <p className="text-xs font-bold uppercase text-gray-500 mb-2">Saved Acq. Cost</p>
                            <p className="text-2xl font-black text-blue-600">
                                ₹{savedAcquisitionCost.toLocaleString()}
                            </p>
                        </div>

                        <div className="p-4 bg-orange-50 rounded-xl border border-orange-200">
                            <p className="text-xs font-bold uppercase text-gray-500 mb-2">Retention Investment</p>
                            <p className="text-2xl font-black text-orange-600">
                                ₹{retentionInvestment.toLocaleString()}
                            </p>
                        </div>

                        <div className="p-4 bg-purple-50 rounded-xl border border-purple-200">
                            <p className="text-xs font-bold uppercase text-gray-500 mb-2">Net Profit</p>
                            <p className="text-2xl font-black text-purple-600">
                                ₹{netProfit.toLocaleString()}
                            </p>
                        </div>

                        <div className="col-span-2 p-6 bg-gradient-to-r from-green-500 to-emerald-500 rounded-xl text-white">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm font-bold opacity-90 mb-1">Return on Investment (ROI)</p>
                                    <p className="text-5xl font-black">
                                        {roi.toFixed(0)}%
                                    </p>
                                </div>
                                <TrendingUp className="w-12 h-12 opacity-30" />
                            </div>
                            <p className="text-xs mt-3 opacity-90">
                                For every ₹1 invested in retention, you gain ₹{(1 + roi / 100).toFixed(2)} back
                            </p>
                        </div>
                    </motion.div>

                    {/* Action Summary */}
                    <div className="p-4 bg-yellow-50 border-l-4 border-yellow-400 rounded">
                        <p className="text-sm font-bold text-yellow-900 mb-1">💡 Management Summary</p>
                        <p className="text-xs text-yellow-800">
                            By reducing churn by <strong>{retentionImprovement}%</strong>, you save <strong>{customersRetained} customers</strong> and generate
                            <strong> ₹{netProfit.toLocaleString()} in net profit</strong> after retention costs.
                            That's a <strong>{roi.toFixed(0)}% ROI</strong> on your retention investment.
                        </p>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
