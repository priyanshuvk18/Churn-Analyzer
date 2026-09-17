import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { WhyWillChurn } from "./WhyWillChurn";
import { Eye } from "lucide-react";
import { type ICustomer } from "@shared/schema";
import { Badge } from "@/components/ui/badge";

interface CustomerExplanationDialogProps {
    customer: ICustomer;
}

export function CustomerExplanationDialog({ customer }: CustomerExplanationDialogProps) {
    // Generate a simple explanation based on customer data
    const generateSimpleExplanation = (): string => {
        const tenure = customer.tenure || 0;
        const contract = customer.contract || "unknown";
        const riskLevel = customer.riskLevel || "Low";
        const probability = (customer.predictionProbability || 0) * 100;

        let situation = "";
        if (tenure < 6) {
            situation = "This is a new customer (less than 6 months). New customers often haven't developed loyalty yet and are more likely to switch providers.";
        } else if (tenure > 48) {
            situation = "This is a long-term customer (over 4 years). While they've stuck with us, changes in their situation could still trigger churn.";
        } else {
            situation = `This customer has been with us for ${tenure} months. They're in a moderate tenure range where retention efforts can be most effective.`;
        }

        let reasons = [];

        if (contract === "Month-to-month") {
            reasons.push("They're on a month-to-month contract, which means they can leave anytime without penalty");
        }

        if (customer.monthlyCharges && customer.monthlyCharges > 80) {
            reasons.push(`High monthly charges (₹${customer.monthlyCharges}) may be creating price sensitivity`);
        }

        if (customer.techSupport === "No") {
            reasons.push("No tech support subscription - they may face unresolved issues that frustrate them");
        }

        if (customer.internetService === "Fiber optic") {
            reasons.push("Fiber optic users often have higher expectations for speed and reliability");
        }

        if (tenure < 12) {
            reasons.push("Short tenure means they haven't invested much time with us yet");
        }

        // Ensure we have at least 2 reasons
        if (reasons.length === 0) {
            reasons.push("General market competition and consumer behavior patterns");
            reasons.push("Potential service quality or pricing concerns");
        }

        let actions = [];

        if (contract === "Month-to-month") {
            actions.push("Offer a loyalty discount for switching to an annual contract");
        }

        if (customer.techSupport === "No") {
            actions.push("Provide a complimentary 3-month tech support trial");
        }

        if (customer.monthlyCharges && customer.monthlyCharges > 80) {
            actions.push("Review their plan to find cost optimization opportunities");
        }

        actions.push("Schedule a proactive check-in call to address any concerns");

        if (riskLevel === "High") {
            actions.push("Assign a dedicated account manager for personalized attention");
        }

        return `**The Situation:** ${situation} They're currently at ${riskLevel.toLowerCase()} risk with a ${probability.toFixed(0)}% churn probability.\n\n**Why They Might Leave:**\n${reasons.slice(0, 3).map(r => `• ${r}`).join('\n')}\n\n**What We Can Do:**\n${actions.slice(0, 3).map(a => `• ${a}`).join('\n')}`;
    };

    return (
        <Dialog>
            <DialogTrigger asChild>
                <Button variant="outline" size="sm" className="gap-2">
                    <Eye className="h-4 w-4" />
                    View Analysis
                </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-3">
                        <span>Customer #{customer.id} - Churn Analysis</span>
                        <Badge variant={customer.prediction ? "destructive" : "default"}>
                            {customer.prediction ? "Likely to Churn" : "Likely to Stay"}
                        </Badge>
                    </DialogTitle>
                    <DialogDescription>
                        Detailed explanation of churn risk factors and recommended retention actions
                    </DialogDescription>
                </DialogHeader>

                <div className="mt-4 space-y-4">
                    {/* Customer Quick Stats */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 p-4 bg-secondary/30 rounded-lg">
                        <div>
                            <p className="text-xs text-muted-foreground">Tenure</p>
                            <p className="text-sm font-bold">{customer.tenure} months</p>
                        </div>
                        <div>
                            <p className="text-xs text-muted-foreground">Monthly Charges</p>
                            <p className="text-sm font-bold">₹{customer.monthlyCharges}</p>
                        </div>
                        <div>
                            <p className="text-xs text-muted-foreground">Contract</p>
                            <p className="text-sm font-bold">{customer.contract}</p>
                        </div>
                        <div>
                            <p className="text-xs text-muted-foreground">Risk Score</p>
                            <p className="text-sm font-bold">{((customer.predictionProbability || 0) * 100).toFixed(0)}%</p>
                        </div>
                    </div>

                    {/* Detailed Explanation */}
                    <WhyWillChurn
                        detailedExplanation={generateSimpleExplanation()}
                        riskLevel={customer.riskLevel as "Low" | "Medium" | "High" || "Low"}
                    />

                    {/* Churn Cost Impact */}
                    {customer.churnCost && (
                        <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                            <h4 className="text-sm font-bold text-red-900 mb-1">Revenue Impact</h4>
                            <p className="text-xs text-red-700">
                                If this customer churns, we stand to lose approximately{" "}
                                <span className="font-bold">₹{customer.churnCost.toLocaleString()}</span> in annual revenue.
                            </p>
                        </div>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
}
