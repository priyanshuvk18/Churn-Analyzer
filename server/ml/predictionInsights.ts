import type { MLPrediction } from "./pythonBridge";

const FEATURE_LABELS: Record<string, string> = {
    gender: "Gender",
    seniorCitizen: "Senior Citizen",
    partner: "Partner",
    dependents: "Dependents",
    tenure: "Tenure",
    phoneService: "Phone Service",
    multipleLines: "Multiple Lines",
    internetService: "Internet Service",
    onlineSecurity: "Online Security",
    onlineBackup: "Online Backup",
    deviceProtection: "Device Protection",
    techSupport: "Tech Support",
    streamingTV: "Streaming TV",
    streamingMovies: "Streaming Movies",
    contract: "Contract",
    paperlessBilling: "Paperless Billing",
    paymentMethod: "Payment Method",
    monthlyCharges: "Monthly Charges",
    totalCharges: "Total Charges",
};

const ACTIONS: Record<string, {
    name: string;
    action: string;
}> = {
    contract: {
        name: "Contract Flexibility",
        action: "Discuss suitable long-term contract options with the customer.",
    },
    tenure: {
        name: "Customer Engagement",
        action: "Schedule a customer check-in and review onboarding or loyalty needs.",
    },
    monthlyCharges: {
        name: "Pricing Plan Review",
        action: "Review the current plan and available affordable alternatives.",
    },
    totalCharges: {
        name: "Billing Review",
        action: "Review billing history and explain available plan options.",
    },
    techSupport: {
        name: "Support Assistance",
        action: "Offer a dedicated technical support session.",
    },
    internetService: {
        name: "Service Quality Review",
        action: "Ask about service satisfaction and offer a connection health check.",
    },
    onlineSecurity: {
        name: "Security Assistance",
        action: "Explain available security features and optional protection plans.",
    },
    paymentMethod: {
        name: "Payment Convenience",
        action: "Discuss convenient payment alternatives.",
    },
    onlineBackup: {
        name: "Backup Assistance",
        action: "Review available backup services based on customer needs.",
    },
    deviceProtection: {
        name: "Device Protection Review",
        action: "Explain available device protection options.",
    },
};

export function buildPredictionInsights(
    result: MLPrediction,
) {

    const contributions =
        result.feature_contributions ?? [];

    const explanation = contributions.map(item => ({
        feature: FEATURE_LABELS[item.feature] ?? item.feature,
        featureKey: item.feature,
        value: String(item.value),
        impact: item.shap_value,
        direction: item.direction,
        impactPercentagePoints:
            item.impact_percentage_points,
    }));

    const riskFactors =
        result.top_risk_factors ?? [];

    const protectiveFactors =
        result.top_protective_factors ?? [];

    const actionableFactor = riskFactors.find(
        item => ACTIONS[item.feature] !== undefined,
    );

    const strategy =
        result.risk_level === "LOW"
            ? undefined
            : actionableFactor
                ? ACTIONS[actionableFactor.feature]
                : {
                    name: "Customer Satisfaction Review",
                    action: "Contact the customer to understand their service needs.",
                };

    const probability =
        (result.churn_probability * 100).toFixed(1);

    const riskText = riskFactors
        .slice(0, 3)
        .map(item =>
            `${FEATURE_LABELS[item.feature] ?? item.feature}: ` +
            `${item.value} (+${item.impact_percentage_points.toFixed(2)} percentage points)`
        )
        .join("\n");

    const protectiveText = protectiveFactors
        .slice(0, 3)
        .map(item =>
            `${FEATURE_LABELS[item.feature] ?? item.feature}: ` +
            `${item.value} (${item.impact_percentage_points.toFixed(2)} percentage points)`
        )
        .join("\n");

    const aiInsight = [
        `Estimated churn probability: ${probability}%.`,
        `Risk level: ${result.risk_level}.`,
        strategy?.action ?? result.recommended_action,
    ].join("\n");

    const detailedExplanation = [
        `Model assessment: ${probability}% estimated churn probability.`,
        `Risk-increasing factors:\n${riskText || "None identified."}`,
        `Risk-decreasing factors:\n${protectiveText || "None identified."}`,
        `Recommended action: ${strategy?.action ?? result.recommended_action}`,
        "These are model-based associations, not confirmed causes of churn.",
    ].join("\n\n");

    return {
        explanation,
        strategy,
        aiInsight,
        detailedExplanation,
    };
}
