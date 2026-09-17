import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Gift, TrendingUp, Headphones, Users, IndianRupee, Target, Award } from "lucide-react";
import { motion } from "framer-motion";

interface RetentionTactic {
    id?: number;
    name: string;
    category: string;
    description: string;
    estimatedCost: number;
    targetSegment: string;
    score?: number;
    confidence?: number;
}

interface Props {
    tactics: RetentionTactic[];
    onApplyTactic?: (tactic: RetentionTactic) => void;
}

const CATEGORY_CONFIG = {
    Discount: {
        icon: IndianRupee,
        color: "text-green-600",
        bgColor: "bg-green-50",
        borderColor: "border-green-200",
    },
    Upgrade: {
        icon: TrendingUp,
        color: "text-blue-600",
        bgColor: "bg-blue-50",
        borderColor: "border-blue-200",
    },
    Support: {
        icon: Headphones,
        color: "text-purple-600",
        bgColor: "bg-purple-50",
        borderColor: "border-purple-200",
    },
    Engagement: {
        icon: Users,
        color: "text-orange-600",
        bgColor: "bg-orange-50",
        borderColor: "border-orange-200",
    },
};

export function RetentionTacticsDisplay({ tactics, onApplyTactic }: Props) {
    if (!tactics || tactics.length === 0) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Gift className="w-5 h-5" />
                        Recommended Retention Tactics
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="text-center py-8 text-muted-foreground">
                        No retention tactics recommended for this customer
                    </div>
                </CardContent>
            </Card>
        );
    }

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <div>
                    <h3 className="text-lg font-bold flex items-center gap-2">
                        <Gift className="w-5 h-5 text-primary" />
                        AI-Recommended Retention Tactics
                    </h3>
                    <p className="text-sm text-muted-foreground mt-1">
                        Personalized strategies to retain this customer
                    </p>
                </div>
            </div>

            <Alert className="border-blue-200 bg-blue-50">
                <Target className="h-4 w-4 text-blue-600" />
                <AlertDescription className="text-sm text-blue-900">
                    These tactics are ranked by AI based on customer profile, churn risk, and historical success rates
                </AlertDescription>
            </Alert>

            <div className="grid gap-4">
                {tactics.map((tactic, index) => {
                    const config = CATEGORY_CONFIG[tactic.category as keyof typeof CATEGORY_CONFIG] || CATEGORY_CONFIG.Engagement;
                    const Icon = config.icon;
                    const rankLabel = index === 0 ? "Best Match" : index === 1 ? "Good Match" : "Alternative";
                    const rankColor = index === 0 ? "bg-gradient-to-r from-yellow-400 to-orange-500" : index === 1 ? "bg-gradient-to-r from-blue-400 to-blue-600" : "bg-gradient-to-r from-gray-400 to-gray-600";

                    return (
                        <motion.div
                            key={index}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: index * 0.1 }}
                        >
                            <Card className={`${config.borderColor} border-2 hover:shadow-lg transition-shadow relative overflow-hidden`}>
                                {/* Rank Badge */}
                                <div className={`absolute top-0 right-0 ${rankColor} text-white text-xs font-bold px-3 py-1 rounded-bl-lg`}>
                                    #{index + 1} {rankLabel}
                                </div>

                                <CardHeader className={config.bgColor}>
                                    <div className="flex items-start gap-4">
                                        <div className={`p-3 rounded-lg bg-white shadow-sm`}>
                                            <Icon className={`w-6 h-6 ${config.color}`} />
                                        </div>
                                        <div className="flex-1">
                                            <CardTitle className="text-lg">{tactic.name}</CardTitle>
                                            <CardDescription className="mt-1">
                                                {tactic.description}
                                            </CardDescription>
                                        </div>
                                    </div>
                                </CardHeader>

                                <CardContent className="pt-4">
                                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                                        {/* Category */}
                                        <div>
                                            <p className="text-xs text-gray-600 mb-1">Category</p>
                                            <Badge className={`${config.color.replace('text-', 'bg-')} text-white`}>
                                                {tactic.category}
                                            </Badge>
                                        </div>

                                        {/* Target Segment */}
                                        <div>
                                            <p className="text-xs text-gray-600 mb-1">Target</p>
                                            <Badge variant="outline">{tactic.targetSegment}</Badge>
                                        </div>

                                        {/* Estimated Cost */}
                                        <div>
                                            <p className="text-xs text-gray-600 mb-1">Est. Cost</p>
                                            <p className="text-sm font-bold text-gray-900">
                                                ₹{tactic.estimatedCost}
                                            </p>
                                        </div>

                                        {/* Confidence Score */}
                                        {tactic.confidence && (
                                            <div>
                                                <p className="text-xs text-gray-600 mb-1">Confidence</p>
                                                <div className="flex items-center gap-1">
                                                    <Award className="w-4 h-4 text-yellow-500" />
                                                    <p className="text-sm font-bold text-gray-900">
                                                        {(tactic.confidence * 100).toFixed(0)}%
                                                    </p>
                                                </div>
                                            </div>
                                        )}
                                    </div>

                                    {/* ROI Estimate */}
                                    <div className="bg-gradient-to-r from-green-50 to-emerald-50 p-3 rounded-lg mb-4 border border-green-200">
                                        <p className="text-xs text-green-800 font-semibold">💰 Expected ROI</p>
                                        <p className="text-sm text-green-900 mt-1">
                                            Retention value: <span className="font-bold">₹2,400+</span> vs Cost: <span className="font-bold">₹{tactic.estimatedCost}</span>
                                            {" "}= <span className="font-black text-green-700">{((2400 - tactic.estimatedCost) / tactic.estimatedCost * 100).toFixed(0)}% ROI</span>
                                        </p>
                                    </div>

                                    {/* Apply Button */}
                                    {onApplyTactic && (
                                        <Button
                                            onClick={() => onApplyTactic(tactic)}
                                            className="w-full"
                                            variant={index === 0 ? "default" : "outline"}
                                        >
                                            {index === 0 ? "Apply This Tactic" : "Consider This Option"}
                                        </Button>
                                    )}
                                </CardContent>
                            </Card>
                        </motion.div>
                    );
                })}
            </div>
        </div>
    );
}
