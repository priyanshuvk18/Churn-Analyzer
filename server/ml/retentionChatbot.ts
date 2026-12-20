import { generateRetentionGuidance } from "./groundedProvider";
import { storage } from "../storage";
import { predictCustomer } from "./pythonBridge";
import { buildPredictionInsights } from "./predictionInsights";

const suggestions = [
    "Why is this customer at risk?",
    "What retention actions can we take?",
    "Show account summary"
];

export async function chatWithRetentionBot(
    message: string,
    customerId?: string | object | number,
    _context?: unknown,
    userId?: string | number
) {
    const respond = (response: string) => ({
        response,
        suggestions
    });

    const uid = Number(userId);

    if (!Number.isSafeInteger(uid) || uid <= 0) {
        return respond("Authentication required.");
    }

    if (
        typeof message !== "string" ||
        !message.trim() ||
        message.length > 2000
    ) {
        return respond("Enter a valid question of up to 2000 characters.");
    }


    const normalized = message.trim().toLowerCase();

    if (/^(hi|hello|hey|namaste|good morning|good evening|good afternoon)[!. ]*$/.test(normalized)) {
        return respond(
            "Hello! I am your ChurnGuard AI assistant. " +
            "I can help with customer churn, billing concerns, " +
            "retention strategies and customer risk analysis. " +
            "How can I help you today?"
        );
    }

    if (/^(thanks|thank you|thankyou|dhanyavad)[!. ]*$/.test(normalized)) {
        return respond(
            "You're welcome! Let me know if you need more help with customer retention."
        );
    }

    if (customerId == null) {
        const query = message.toLowerCase();

        if (/this customer|account summary|probability|shap|their risk/.test(query)) {
            return respond("Select a saved customer for verified customer analysis.");
        }

        const topic =
            /bill|price|cost/.test(query) ? "billing review" :
            /contract/.test(query) ? "contract options" :
            /support|service/.test(query) ? "service quality" :
            /feedback/.test(query) ? "customer feedback" :
            "customer retention";

        const result = await generateRetentionGuidance(topic);

        return {
            response: result.text +
                "\n\nSource: " + result.provider +
                " (general guidance, not customer-specific analysis).",
            suggestions,
            provider: result.provider
        };
    }

    if (
        typeof customerId !== "string" &&
        typeof customerId !== "number"
    ) {
        return respond("Invalid customer selection.");
    }

    const id = Number(customerId);

    if (!Number.isSafeInteger(id) || id <= 0) {
        return respond("Invalid customer selection.");
    }

    try {
        const customer = await storage.getCustomer(id, uid);

        if (!customer || Number(customer.userId) !== uid) {
            return respond("Customer not found or unavailable.");
        }

        const result = await predictCustomer(customer, true);
        const insights = buildPredictionInsights(result);
        const query = message.toLowerCase();

        const risk =
            `Estimated churn probability: ${(result.churn_probability * 100).toFixed(2)}%` +
            `\nRisk level: ${result.risk_level}` +
            `\nModel: ${result.model} v${result.pipeline_version}` +
            `\nDecision threshold: ${(result.decision_threshold * 100).toFixed(0)}%`;

        const factors = (result.top_risk_factors ?? [])
            .slice(0, 5)
            .map(f =>
                `${f.feature}: ${f.value} (+${f.impact_percentage_points.toFixed(2)} percentage points)`
            ).join("\n");

        if (/roi|success rate|history|accepted|benchmark|lifetime value/.test(query)) {
            return respond(
                "Verified historical retention outcomes are not available " +
                "in this chatbot. ROI and success rates cannot be estimated reliably."
            );
        }

        if (/summary|account|details/.test(query)) {
            return respond(
                `Account summary\nTenure: ${customer.tenure} months` +
                `\nContract: ${customer.contract}` +
                `\nMonthly charges: ${customer.monthlyCharges}` +
                `\nInternet service: ${customer.internetService}\n\n${risk}`
            );
        }

        if (/offer|action|tactic|recommend|discount/.test(query)) {
            return respond(
                `${risk}\n\n${insights.detailedExplanation}` +
                "\n\nRecommendations require human approval. " +
                "Their effectiveness has not been established."
            );
        }

        if (/risk|churn|why|probability|leave/.test(query)) {
            return respond(
                `${risk}\n\nRisk-increasing factors:\n` +
                `${factors || "No positive factors available."}` +
                "\n\nSHAP explains model associations, not proven causes."
            );
        }

        return respond(
            "I can provide verified account summaries, churn risk, " +
            "SHAP explanations and suggested retention actions. " +
            "Please ask about one of these topics."
        );
    } catch {
        return respond(
            "Verified customer analysis is currently unavailable. " +
            "No estimated or fabricated result has been substituted."
        );
    }
}

export function getQuickAnswer(
    _query: string,
    _customerData: unknown,
    _context: unknown
): string | null {
    return null;
}
