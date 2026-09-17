import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertCircle, Lightbulb, TrendingDown } from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

interface WhyWillChurnProps {
    detailedExplanation?: string;
    riskLevel: "Low" | "Medium" | "High";
    className?: string;
}

export function WhyWillChurn({ detailedExplanation, riskLevel, className }: WhyWillChurnProps) {
    // Parse the explanation into sections
    const parseExplanation = (text: string) => {
        const sections = {
            situation: "",
            reasons: [] as string[],
            actions: [] as string[],
        };

        // Split by markdown headers
        const situationMatch = text.match(/\*\*The Situation:\*\*\s*([^*]+)/);
        const reasonsMatch = text.match(/\*\*Why They Might Leave:\*\*\s*([\s\S]*?)\*\*What We Can Do:\*\*/);
        const actionsMatch = text.match(/\*\*What We Can Do:\*\*\s*([\s\S]*?)$/);

        if (situationMatch) {
            sections.situation = situationMatch[1].trim();
        }

        if (reasonsMatch) {
            const reasonText = reasonsMatch[1].trim();
            sections.reasons = reasonText
                .split('\n')
                .filter(line => line.trim().startsWith('•') || line.trim().startsWith('-'))
                .map(line => line.replace(/^[•\-]\s*/, '').trim());
        }

        if (actionsMatch) {
            const actionText = actionsMatch[1].trim();
            sections.actions = actionText
                .split('\n')
                .filter(line => line.trim().startsWith('•') || line.trim().startsWith('-'))
                .map(line => line.replace(/^[•\-]\s*/, '').trim());
        }

        return sections;
    };

    const sections = detailedExplanation ? parseExplanation(detailedExplanation) : { situation: "", reasons: [], actions: [] };

    const getRiskColor = () => {
        switch (riskLevel) {
            case "High":
                return "border-red-200 bg-gradient-to-br from-red-50 to-orange-50";
            case "Medium":
                return "border-orange-200 bg-gradient-to-br from-orange-50 to-yellow-50";
            default:
                return "border-green-200 bg-gradient-to-br from-green-50 to-emerald-50";
        }
    };

    const getRiskIcon = () => {
        switch (riskLevel) {
            case "High":
                return <AlertCircle className="w-5 h-5 text-red-600" />;
            case "Medium":
                return <TrendingDown className="w-5 h-5 text-orange-600" />;
            default:
                return <Lightbulb className="w-5 h-5 text-green-600" />;
        }
    };

    // Conditional rendering instead of early return
    if (!detailedExplanation) {
        return null;
    }

    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.2 }}
            className={className}
        >
            <Card className={cn("border-2 shadow-lg overflow-hidden", getRiskColor())}>
                <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-lg">
                        {getRiskIcon()}
                        <span>Why This Customer Might Leave</span>
                    </CardTitle>
                </CardHeader>
                <CardContent className="space-y-5">
                    {/* The Situation */}
                    {sections.situation && (
                        <div className="p-4 bg-white/60 rounded-xl border border-gray-200/50">
                            <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2 flex items-center gap-1">
                                <div className="w-1.5 h-1.5 rounded-full bg-blue-500"></div>
                                Current Situation
                            </h4>
                            <p className="text-sm text-gray-700 leading-relaxed">{sections.situation}</p>
                        </div>
                    )}

                    {/* Why They Might Leave */}
                    {sections.reasons.length > 0 && (
                        <div className="p-4 bg-white/60 rounded-xl border border-red-200/50">
                            <h4 className="text-xs font-bold uppercase tracking-wider text-red-600 mb-3 flex items-center gap-1">
                                <TrendingDown className="w-3.5 h-3.5" />
                                Risk Factors
                            </h4>
                            <ul className="space-y-2">
                                {sections.reasons.map((reason, index) => (
                                    <motion.li
                                        key={index}
                                        initial={{ opacity: 0, x: -10 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        transition={{ duration: 0.3, delay: 0.1 * index }}
                                        className="flex items-start gap-2 text-sm text-gray-700"
                                    >
                                        <span className="inline-block w-1.5 h-1.5 rounded-full bg-red-500 mt-1.5 flex-shrink-0"></span>
                                        <span className="leading-relaxed">{reason}</span>
                                    </motion.li>
                                ))}
                            </ul>
                        </div>
                    )}

                    {/* What We Can Do */}
                    {sections.actions.length > 0 && (
                        <div className="p-4 bg-white/60 rounded-xl border border-green-200/50">
                            <h4 className="text-xs font-bold uppercase tracking-wider text-green-600 mb-3 flex items-center gap-1">
                                <Lightbulb className="w-3.5 h-3.5" />
                                Recommended Actions
                            </h4>
                            <ul className="space-y-2">
                                {sections.actions.map((action, index) => (
                                    <motion.li
                                        key={index}
                                        initial={{ opacity: 0, x: -10 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        transition={{ duration: 0.3, delay: 0.1 * index }}
                                        className="flex items-start gap-2 text-sm text-gray-700"
                                    >
                                        <span className="inline-block w-1.5 h-1.5 rounded-full bg-green-500 mt-1.5 flex-shrink-0"></span>
                                        <span className="leading-relaxed font-medium">{action}</span>
                                    </motion.li>
                                ))}
                            </ul>
                        </div>
                    )}
                </CardContent>
            </Card>
        </motion.div>
    );
}
