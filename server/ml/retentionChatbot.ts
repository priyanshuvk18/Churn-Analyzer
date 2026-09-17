import { generateContent } from "./ai";
import { getRecommendedTactics } from "./retentionEngine";
import { storage } from "../storage";

/**
 * AI Retention Support Chatbot
 */
export async function chatWithRetentionBot(
    message: string,
    customerId?: string | object,
    context?: any,
    userId?: string | number
) {
    try {
        let customerData = null;
        let recommendedTactics: any[] = [];

        if (customerId) {
            const customer = await storage.getCustomer(String(customerId), userId);

            if (customer) {
                customerData = customer;

                if (context?.churnProbability && context?.riskLevel) {
                    recommendedTactics = await getRecommendedTactics(
                        customerData,
                        context.churnProbability,
                        context.riskLevel
                    );
                }
            }
        }

        const systemPrompt = `You are an AI Retention Support Specialist helping support agents and customers with churn prevention.

Your knowledge base includes:
- Customer risk analysis and churn prevention strategies
- Retention offers and tactics
- Account health and usage patterns

Guidelines:
- Be empathetic and solution-focused
- Provide specific, actionable recommendations
- Reference data when available
- Keep responses concise and clear
- Use a professional but friendly tone

${customerData ? `
CUSTOMER CONTEXT:
- Customer ID: ${customerData.id}
- Tenure: ${customerData.tenure} months
- Monthly Charges: ${customerData.monthlyCharges}
- Contract: ${customerData.contract}
- Internet Service: ${customerData.internetService}
- Tech Support: ${customerData.techSupport}
- Payment Method: ${customerData.paymentMethod}
${context?.churnProbability ? `- Churn Risk: ${(context.churnProbability * 100).toFixed(0)}% (${context.riskLevel})` : ''}
` : ''}

${recommendedTactics.length > 0 ? `
RECOMMENDED RETENTION TACTICS:
${recommendedTactics.slice(0, 3).map((t: any, i: number) => `${i + 1}. ${t.name} - ${t.description} (Confidence: ${(t.confidence * 100).toFixed(0)}%)`).join('\n')}
` : ''}
`;

        const botResponse = await generateContent(message, systemPrompt);

        if (!botResponse) {
            return {
                response: "AI chatbot is likely unavailable. Please ensure GEMINI_API_KEY or OPENAI_API_KEY is configured.",
                suggestions: []
            };
        }

        const suggestions = generateSmartSuggestions(message, customerData, context);

        return {
            response: botResponse,
            suggestions,
            customerData: customerData ? {
                id: customerData.id,
                tenure: customerData.tenure,
                monthlyCharges: customerData.monthlyCharges,
                riskLevel: context?.riskLevel
            } : null
        };

    } catch (error: any) {
        console.error("Retention chatbot error:", error);
        return {
            response: "I encountered an error processing your request. Please try again.",
            suggestions: ["Why is this customer at risk?", "What offers can we make?", "Show account summary"]
        };
    }
}

/**
 * Generate contextual follow-up suggestions
 */
function generateSmartSuggestions(
    message: string,
    customerData: any,
    context: any
): string[] {
    const lowerMessage = message.toLowerCase();

    if (lowerMessage.includes('risk') || lowerMessage.includes('churn') || lowerMessage.includes('why')) {
        return [
            "What retention tactics do you recommend?",
            "What's the probability they'll leave?",
            "Has anything been tried before?",
            "Show me similar customer cases"
        ];
    }

    if (lowerMessage.includes('offer') || lowerMessage.includes('deal') || lowerMessage.includes('discount') || lowerMessage.includes('tactic')) {
        return [
            "Which offer has the best success rate?",
            "What's the cost vs. benefit?",
            "Can we auto-apply the best offer?",
            "Show me the ROI of each tactic"
        ];
    }

    if (lowerMessage.includes('account') || lowerMessage.includes('summary') || lowerMessage.includes('details')) {
        return [
            "What's their payment history?",
            "How long have they been a customer?",
            "What services do they use?",
            "What's their lifetime value?"
        ];
    }

    if (lowerMessage.includes('success') || lowerMessage.includes('history') || lowerMessage.includes('tried')) {
        return [
            "What offers were accepted?",
            "What didn't work?",
            "Show success rate by tactic type",
            "Compare to industry benchmarks"
        ];
    }

    if (customerData) {
        if (context?.riskLevel === 'High') {
            return [
                "What's the best offer for high-risk customers?",
                "How urgent is this situation?",
                "Can we schedule a call?",
                "What's worked for similar customers?"
            ];
        }
        return [
            "Why is this customer at risk?",
            "What retention offers can we make?",
            "Show account summary",
            "What's the expected ROI?"
        ];
    }

    return [
        "Why is this customer at risk?",
        "What retention tactics work best?",
        "Show me success rates",
        "How do I reduce churn?"
    ];
}

/**
 * Quick answer templates for common questions
 */
export function getQuickAnswer(query: string, customerData: any, context: any): string | null {
    const lowerQuery = query.toLowerCase();

    if (lowerQuery.includes('account summary') || lowerQuery === 'summary') {
        if (!customerData) return "Please select a customer to view their account summary.";
        return `📊 **Account Summary**\n\n**Customer Details:**\n- ID: ${customerData.id}\n- Tenure: ${customerData.tenure} months\n- Contract: ${customerData.contract}\n- Monthly Charges: ₹${customerData.monthlyCharges}\n\n**Services:**\n- Internet: ${customerData.internetService}\n- Tech Support: ${customerData.techSupport}\n- Phone Service: ${customerData.phoneService}\n\n**Payment:**\n- Method: ${customerData.paymentMethod}\n- Paperless Billing: ${customerData.paperlessBilling}\n${context?.churnProbability ? `\n**Risk Status:**\n- Churn Probability: ${(context.churnProbability * 100).toFixed(0)}%\n- Risk Level: ${context.riskLevel}\n- Status: ${context.riskLevel === 'High' ? '🔴 Urgent attention needed' : context.riskLevel === 'Medium' ? '🟡 Monitor closely' : '🟢 Looking good'}` : ''}`;
    }

    if (lowerQuery.includes('why') && (lowerQuery.includes('risk') || lowerQuery.includes('churn'))) {
        if (!context?.churnProbability) {
            return "Run a churn prediction first to see risk factors.";
        }
        return `🎯 **Risk Analysis**\n\nThis customer has a **${(context.churnProbability * 100).toFixed(0)}%** chance of churning (${context.riskLevel} Risk).\n\n**Key Risk Factors:**\n${context.explanation ? context.explanation.slice(0, 3).map((e: any, i: number) => `${i + 1}. ${e.feature}: ${e.value} (${e.impact > 0 ? '+' : ''}${(e.impact * 100).toFixed(0)}% impact)`).join('\n') : '- Analysis not available'}\n\n**What this means:**\n${context.riskLevel === 'High' ? 'Immediate action required.' : context.riskLevel === 'Medium' ? 'Proactive outreach recommended.' : 'Low immediate risk.'}`;
    }

    if (lowerQuery.includes('offer') || lowerQuery.includes('suggest') || lowerQuery.includes('tactic')) {
        if (!context?.recommendedTactics || context.recommendedTactics.length === 0) {
            return "No retention tactics currently recommended for this customer.";
        }
        return `💡 **Recommended Offers**\n${context.recommendedTactics.slice(0, 3).map((t: any, i: number) => `\n**${i + 1}. ${t.name}** (${(t.confidence * 100).toFixed(0)}% confidence)\n- Category: ${t.category}\n- Description: ${t.description}\n- Cost: ₹${t.estimatedCost}`).join('\n')}`;
    }

    return null;
}
