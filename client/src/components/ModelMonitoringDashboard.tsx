import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertTriangle, TrendingDown, TrendingUp, Activity, RefreshCw, CheckCircle2, XCircle } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { apiUrl } from "@/lib/api";

interface ModelHealthData {
    modelHealth: {
        degraded: boolean;
        shouldRetrain: boolean;
        currentAccuracy: number;
        baselineAccuracy: number;
        accuracyDrop?: number;
        needsAttention: boolean;
    };
    dataDrift: {
        driftDetected: boolean;
        driftedFeatures: any[];
        totalFeatures: number;
        message: string;
    };
    realWorldPerformance: {
        accuracy: number | null;
        totalValidations: number;
    } | null;
    recommendations: string[];
}

export function ModelMonitoringDashboard() {
    const [healthData, setHealthData] = useState<ModelHealthData | null>(null);
    const [performanceHistory, setPerformanceHistory] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const fetchMonitoringData = async () => {
        try {
            setRefreshing(true);

            // Fetch model health
            const healthRes = await fetch(apiUrl('/api/monitoring/health'), {
                credentials: 'include',
            });
            if (healthRes.ok) {
                const healthJson = await healthRes.json();
                setHealthData(healthJson);
            }

            // Fetch performance history (assuming model ID 1 for now)
            const historyRes = await fetch(apiUrl('/api/monitoring/performance-history/1'), {
                credentials: 'include',
            });
            if (historyRes.ok) {
                const historyJson = await historyRes.json();
                setPerformanceHistory(historyJson.history || []);
            }
        } catch (error) {
            console.error("Failed to fetch monitoring data:", error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => {
        fetchMonitoringData();
    }, []);

    if (loading) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Activity className="w-5 h-5 animate-pulse" />
                        Model Monitoring
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="text-center py-12 text-muted-foreground">
                        Loading monitoring data...
                    </div>
                </CardContent>
            </Card>
        );
    }

    if (!healthData) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Activity className="w-5 h-5" />
                        Model Monitoring
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="text-center py-12 text-muted-foreground">
                        No monitoring data available. Train a model first.
                    </div>
                </CardContent>
            </Card>
        );
    }

    const { modelHealth, dataDrift, realWorldPerformance, recommendations } = healthData;

    // Prepare chart data
    const chartData = performanceHistory.map((perf: any, index) => ({
        name: `T${index + 1}`,
        accuracy: (perf.accuracy * 100).toFixed(2),
        timestamp: new Date(perf.measuredAt).toLocaleDateString(),
    }));

    return (
        <div className="space-y-6">
            {/* Header with Refresh */}
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-2xl font-bold flex items-center gap-2">
                        <Activity className="w-6 h-6 text-blue-600" />
                        Model Health & Monitoring
                    </h2>
                    <p className="text-sm text-muted-foreground mt-1">
                        Track accuracy, detect drift, and manage model performance
                    </p>
                </div>
                <Button
                    onClick={fetchMonitoringData}
                    disabled={refreshing}
                    variant="outline"
                    className="gap-2"
                >
                    <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
                    Refresh
                </Button>
            </div>

            {/* Alerts & Recommendations */}
            {recommendations.length > 0 && (
                <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                >
                    <Alert
                        className={
                            modelHealth.shouldRetrain
                                ? "border-red-300 bg-red-50"
                                : modelHealth.needsAttention
                                    ? "border-orange-300 bg-orange-50"
                                    : "border-green-300 bg-green-50"
                        }
                    >
                        <AlertTriangle className={
                            modelHealth.shouldRetrain
                                ? "h-4 w-4 text-red-600"
                                : modelHealth.needsAttention
                                    ? "h-4 w-4 text-orange-600"
                                    : "h-4 w-4 text-green-600"
                        } />
                        <AlertTitle className="font-bold">
                            {modelHealth.shouldRetrain
                                ? "⚠️ Action Required"
                                : modelHealth.needsAttention
                                    ? "⚠️ Attention Needed"
                                    : "✅ All Systems Healthy"}
                        </AlertTitle>
                        <AlertDescription>
                            <ul className="mt-2 space-y-1 text-sm">
                                {recommendations.map((rec, idx) => (
                                    <li key={idx}>{rec}</li>
                                ))}
                            </ul>
                        </AlertDescription>
                    </Alert>
                </motion.div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Model Accuracy Status */}
                <Card className={
                    modelHealth.degraded
                        ? "border-red-200 bg-red-50/30"
                        : "border-green-200 bg-green-50/30"
                }>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-base">
                            {modelHealth.degraded ? (
                                <TrendingDown className="w-5 h-5 text-red-600" />
                            ) : (
                                <TrendingUp className="w-5 h-5 text-green-600" />
                            )}
                            Accuracy Status
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-4">
                            <div>
                                <p className="text-xs text-gray-600 mb-1">Current Accuracy</p>
                                <p className="text-3xl font-black text-gray-900">
                                    {(modelHealth.currentAccuracy * 100).toFixed(1)}%
                                </p>
                            </div>
                            {modelHealth.baselineAccuracy > 0 && (
                                <div className="pt-3 border-t">
                                    <p className="text-xs text-gray-600 mb-1">Baseline Accuracy</p>
                                    <p className="text-xl font-bold text-gray-700">
                                        {(modelHealth.baselineAccuracy * 100).toFixed(1)}%
                                    </p>
                                    {modelHealth.accuracyDrop !== undefined && (
                                        <p className={`text-xs mt-1 ${modelHealth.degraded ? 'text-red-600' : 'text-green-600'
                                            }`}>
                                            {modelHealth.degraded ? '↓' : '↑'} {Math.abs(modelHealth.accuracyDrop * 100).toFixed(1)}% change
                                        </p>
                                    )}
                                </div>
                            )}
                            <Badge className={
                                modelHealth.degraded ? "bg-red-600" : "bg-green-600"
                            }>
                                {modelHealth.degraded ? "Degraded" : "Healthy"}
                            </Badge>
                        </div>
                    </CardContent>
                </Card>

                {/* Data Drift Status */}
                <Card className={
                    dataDrift.driftDetected
                        ? "border-orange-200 bg-orange-50/30"
                        : "border-blue-200 bg-blue-50/30"
                }>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-base">
                            <Activity className="w-5 h-5 text-orange-600" />
                            Data Drift Detection
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-4">
                            <div>
                                <p className="text-xs text-gray-600 mb-1">Features Monitored</p>
                                <p className="text-3xl font-black text-gray-900">
                                    {dataDrift.totalFeatures}
                                </p>
                            </div>
                            <div className="pt-3 border-t">
                                <p className="text-xs text-gray-600 mb-1">Drifted Features</p>
                                <p className="text-xl font-bold text-orange-600">
                                    {dataDrift.driftedFeatures.length}
                                </p>
                            </div>
                            <Badge className={
                                dataDrift.driftDetected ? "bg-orange-600" : "bg-blue-600"
                            }>
                                {dataDrift.driftDetected ? "Drift Detected" : "No Drift"}
                            </Badge>
                            {dataDrift.driftedFeatures.length > 0 && (
                                <div className="mt-3 text-xs text-gray-600">
                                    <p className="font-semibold mb-1">Affected Features:</p>
                                    <ul className="list-disc list-inside">
                                        {dataDrift.driftedFeatures.slice(0, 3).map((feature: any, idx) => (
                                            <li key={idx}>{feature.feature}</li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                        </div>
                    </CardContent>
                </Card>

                {/* Real-World Performance */}
                <Card className="border-purple-200 bg-purple-50/30">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-base">
                            <CheckCircle2 className="w-5 h-5 text-purple-600" />
                            Real-World Performance
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-4">
                            {realWorldPerformance && realWorldPerformance.accuracy !== null ? (
                                <>
                                    <div>
                                        <p className="text-xs text-gray-600 mb-1">Validated Accuracy</p>
                                        <p className="text-3xl font-black text-purple-600">
                                            {(realWorldPerformance.accuracy * 100).toFixed(1)}%
                                        </p>
                                    </div>
                                    <div className="pt-3 border-t">
                                        <p className="text-xs text-gray-600 mb-1">Total Validations</p>
                                        <p className="text-xl font-bold text-gray-700">
                                            {realWorldPerformance.totalValidations}
                                        </p>
                                    </div>
                                    <Badge className="bg-purple-600">Validated</Badge>
                                </>
                            ) : (
                                <div className="text-center py-6">
                                    <XCircle className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                                    <p className="text-sm text-gray-600">
                                        Not enough validated predictions yet
                                    </p>
                                    <p className="text-xs text-gray-500 mt-1">
                                        Need {realWorldPerformance?.totalValidations || 0}/50 validations
                                    </p>
                                </div>
                            )}
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Performance History Chart */}
            {chartData.length > 0 && (
                <Card>
                    <CardHeader>
                        <CardTitle>Accuracy Over Time</CardTitle>
                        <CardDescription>Model performance trend analysis</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="h-[300px]">
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={chartData}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                                    <XAxis
                                        dataKey="name"
                                        stroke="#6b7280"
                                        style={{ fontSize: '12px' }}
                                    />
                                    <YAxis
                                        stroke="#6b7280"
                                        style={{ fontSize: '12px' }}
                                        domain={[0, 100]}
                                    />
                                    <Tooltip
                                        contentStyle={{
                                            backgroundColor: 'white',
                                            border: '1px solid #e5e7eb',
                                            borderRadius: '8px',
                                            padding: '8px 12px',
                                        }}
                                    />
                                    <Legend />
                                    <Line
                                        type="monotone"
                                        dataKey="accuracy"
                                        stroke="#3b82f6"
                                        strokeWidth={3}
                                        dot={{ fill: '#3b82f6', r: 4 }}
                                        activeDot={{ r: 6 }}
                                        name="Accuracy (%)"
                                    />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>
                    </CardContent>
                </Card>
            )}
        </div>
    );
}
