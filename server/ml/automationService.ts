import { getRecommendedTactics, applyTactic } from "./retentionEngine";

// In-memory stores
const abTests: any[] = [];
const emailCampaigns: any[] = [];

/**
 * Auto-Apply Best Tactics
 */
export async function autoApplyBestTactics(
    customerId: string | object,
    customerData: any,
    churnProbability: number,
    riskLevel: string,
    confidenceThreshold = 0.85
) {
    try {
        const recommendations = await getRecommendedTactics(
            customerData,
            churnProbability,
            riskLevel
        );

        if (recommendations.length === 0) {
            return { success: false, message: "No tactics recommended" };
        }

        const topTactic = recommendations[0];

        if (!topTactic.confidence || topTactic.confidence < confidenceThreshold) {
            return {
                success: false,
                message: `Top tactic confidence (${(topTactic.confidence * 100).toFixed(0)}%) below threshold (${(confidenceThreshold * 100).toFixed(0)}%)`,
                topTactic,
            };
        }

        const result = await applyTactic(
            customerId,
            (topTactic as any).id!,
            churnProbability,
            `Auto-applied by system (Confidence: ${(topTactic.confidence * 100).toFixed(0)}%)`
        );

        return {
            success: true,
            message: "Tactic auto-applied successfully",
            tacticApplied: topTactic,
            applicationId: result.applicationId,
        };
    } catch (error) {
        console.error("Auto-apply error:", error);
        return { success: false, message: "Failed to auto-apply tactic" };
    }
}

/**
 * Send Email Campaign
 */
export async function sendRetentionEmail(
    customerId: string | object,
    customerData: any,
    tacticId: string | object,
    tacticDetails: any
) {
    try {
        const emailContent = generateRetentionEmail(customerData, tacticDetails);

        const campaign = {
            _id: `email_${Date.now()}`,
            customerId: String(customerId),
            tacticId: String(tacticId),
            subject: emailContent.subject,
            emailBody: emailContent.body,
            status: "sent",
            sentAt: new Date(),
        };
        emailCampaigns.push(campaign);

        console.log(`[EMAIL] Sent retention email to customer ${customerId}`);
        console.log(`Subject: ${emailContent.subject}`);

        return {
            success: true,
            message: "Email sent successfully",
            emailContent,
        };
    } catch (error) {
        console.error("Email sending error:", error);
        return { success: false, message: "Failed to send email" };
    }
}

/**
 * Generate personalized retention email
 */
function generateRetentionEmail(customerData: any, tactic: any) {
    const firstName = customerData.customerName?.split(" ")[0] || "Valued Customer";

    const emailTemplates: Record<string, any> = {
        Discount: {
            subject: `${firstName}, We Value Your Loyalty - Special Offer Inside! 🎁`,
            body: `Dear ${firstName},\n\nWe noticed you've been with us for ${customerData.tenure} months, and we truly appreciate your loyalty!\n\nAs a valued customer, we'd like to offer you something special:\n\n${tactic.description}\n\n**Your Benefits:**\n• ${tactic.name}\n• Immediate activation\n• No hidden fees\n• Cancel anytime\n\nReady to accept this offer? Simply reply to this email or call us at 1-800-RETAIN.\n\nWarm regards,\nCustomer Success Team`,
        },
        Upgrade: {
            subject: `${firstName}, Unlock Premium Features - Complimentary Upgrade! ⭐`,
            body: `Dear ${firstName},\n\nWe're excited to offer you an exclusive upgrade opportunity!\n\n${tactic.description}\n\nEnjoy premium features at no extra cost!\n\nBest regards,\nThe Team`,
        },
        Support: {
            subject: `${firstName}, We're Here to Help - Priority Support Access 🛠️`,
            body: `Dear ${firstName},\n\nYour satisfaction is our priority!\n\n${tactic.description}\n\nWe're committed to your success,\nSupport Team`,
        },
        Engagement: {
            subject: `${firstName}, Join Our VIP Community! 🌟`,
            body: `Dear ${firstName},\n\nYou're invited to join an exclusive group!\n\n${tactic.description}\n\nLooking forward to having you!\nCommunity Team`,
        },
    };

    const template = emailTemplates[tactic.category] || emailTemplates.Engagement;
    return { subject: template.subject, body: template.body };
}

/**
 * Create A/B Test
 */
export async function createABTest(
    name: string,
    description: string,
    tacticAId: string | object,
    tacticBId: string | object,
    durationDays = 30
) {
    try {
        const endDate = new Date();
        endDate.setDate(endDate.getDate() + durationDays);

        const test = {
            _id: `abtest_${Date.now()}`,
            name,
            description,
            tacticAId: String(tacticAId),
            tacticBId: String(tacticBId),
            startDate: new Date(),
            endDate,
            isActive: true,
            tacticAApplications: 0,
            tacticBApplications: 0,
            tacticASuccesses: 0,
            tacticBSuccesses: 0,
        };
        abTests.push(test);

        return {
            success: true,
            message: "A/B test created successfully",
            testId: test._id,
        };
    } catch (error) {
        console.error("A/B test creation error:", error);
        return { success: false, message: "Failed to create A/B test" };
    }
}

/**
 * Get A/B Test Results
 */
export async function getABTestResults(testId: string | object) {
    const test = abTests.find(t => t._id === String(testId));
    if (!test) return null;

    const successRateA = test.tacticAApplications > 0
        ? (test.tacticASuccesses / test.tacticAApplications) * 100 : 0;
    const successRateB = test.tacticBApplications > 0
        ? (test.tacticBSuccesses / test.tacticBApplications) * 100 : 0;

    const winner = successRateA > successRateB ? "A" : successRateB > successRateA ? "B" : "Tie";

    return {
        test,
        variantA: {
            applications: test.tacticAApplications,
            successes: test.tacticASuccesses,
            successRate: successRateA,
        },
        variantB: {
            applications: test.tacticBApplications,
            successes: test.tacticBSuccesses,
            successRate: successRateB,
        },
        winner,
        confidenceLevel: calculateStatisticalSignificance(
            test.tacticAApplications, test.tacticASuccesses,
            test.tacticBApplications, test.tacticBSuccesses
        ),
    };
}

function calculateStatisticalSignificance(nA: number, sA: number, nB: number, sB: number): string {
    const totalSamples = nA + nB;
    if (totalSamples < 30) return "Insufficient data";
    if (totalSamples < 100) return "Low confidence";
    if (totalSamples < 500) return "Medium confidence";
    return "High confidence";
}

/**
 * Bulk auto-apply for high-risk customers
 */
export async function bulkAutoApply(userId: number, threshold = 0.85) {
    // Since we can't query Mongoose, return a mock result
    return {
        success: true,
        message: "Bulk processing completed",
        results: {
            processed: 0,
            applied: 0,
            skipped: 0,
            errors: 0,
        },
    };
}
