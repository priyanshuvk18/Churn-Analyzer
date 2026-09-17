/**
 * Retention Tactic Categories
 */
export enum TacticCategory {
    DISCOUNT = "Discount",
    UPGRADE = "Upgrade",
    SUPPORT = "Support",
    ENGAGEMENT = "Engagement",
}

// In-memory stores
const tacticApplications: any[] = [];
let tacticsSeeded = false;

/**
 * Predefined retention tactics with rules
 */
const DEFAULT_TACTICS = [
    {
        id: 1, _id: 1,
        name: "15% Loyalty Discount",
        category: TacticCategory.DISCOUNT,
        description: "Offer 15% discount for 6-month commitment to price-sensitive customers",
        estimatedCost: 180,
        targetSegment: "Regular",
        isActive: true,
        eligibilityCriteria: {
            monthlyChargesMin: 60,
            contractType: "Month-to-month",
            tenureMin: 6,
        },
    },
    {
        id: 2, _id: 2,
        name: "Free Service Upgrade",
        category: TacticCategory.UPGRADE,
        description: "Upgrade to premium service tier at no additional cost for 3 months",
        estimatedCost: 90,
        targetSegment: "VIP",
        isActive: true,
        eligibilityCriteria: {
            monthlyChargesMin: 70,
            tenureMin: 12,
        },
    },
    {
        id: 3, _id: 3,
        name: "Priority Tech Support Access",
        category: TacticCategory.SUPPORT,
        description: "Dedicated support line with 24/7 priority access for 6 months",
        estimatedCost: 50,
        targetSegment: "All",
        isActive: true,
        eligibilityCriteria: {
            techSupport: "No",
            internetService: "Fiber optic",
        },
    },
    {
        id: 4, _id: 4,
        name: "Annual Contract Bonus",
        category: TacticCategory.DISCOUNT,
        description: "Switch to annual contract and get first month free + free device",
        estimatedCost: 120,
        targetSegment: "Regular",
        isActive: true,
        eligibilityCriteria: {
            contractType: "Month-to-month",
            tenureMin: 3,
        },
    },
    {
        id: 5, _id: 5,
        name: "Personalized Account Manager",
        category: TacticCategory.ENGAGEMENT,
        description: "Assign dedicated account manager for personalized service",
        estimatedCost: 75,
        targetSegment: "VIP",
        isActive: true,
        eligibilityCriteria: {
            monthlyChargesMin: 85,
            tenureMin: 24,
        },
    },
    {
        id: 6, _id: 6,
        name: "Service Quality Check",
        category: TacticCategory.SUPPORT,
        description: "Free technician visit to optimize service and resolve issues",
        estimatedCost: 40,
        targetSegment: "All",
        isActive: true,
        eligibilityCriteria: {
            internetService: "Fiber optic",
            tenureMax: 12,
        },
    },
    {
        id: 7, _id: 7,
        name: "Auto-Pay Discount",
        category: TacticCategory.DISCOUNT,
        description: "₹10/month discount for switching to automatic payment",
        estimatedCost: 60,
        targetSegment: "All",
        isActive: true,
        eligibilityCriteria: {
            paymentMethod: ["Mailed check", "Bank transfer (manual)"],
        },
    },
    {
        id: 8, _id: 8,
        name: "Loyalty Rewards Program",
        category: TacticCategory.ENGAGEMENT,
        description: "Enroll in VIP rewards program with exclusive perks and early access",
        estimatedCost: 30,
        targetSegment: "Regular",
        isActive: true,
        eligibilityCriteria: {
            tenureMin: 18,
            monthlyChargesMin: 50,
        },
    },
    {
        id: 9, _id: 9,
        name: "Loyalty Gift Card",
        category: TacticCategory.ENGAGEMENT,
        description: "Send a ₹10 digital gift card as a token of appreciation",
        estimatedCost: 10,
        targetSegment: "All",
        isActive: true,
        eligibilityCriteria: {},
    },
];

/**
 * Initialize retention tactics in database
 */
export async function seedRetentionTactics() {
    if (tacticsSeeded) {
        console.log(`Retention tactics already seeded (${DEFAULT_TACTICS.length} tactics)`);
        return DEFAULT_TACTICS;
    }
    tacticsSeeded = true;
    console.log(`Seeded ${DEFAULT_TACTICS.length} retention tactics`);
    return DEFAULT_TACTICS;
}

/**
 * Check if customer meets eligibility criteria for a tactic
 */
function meetsEligibility(customer: any, criteria: any): boolean {
    if (!criteria) return true;
    if (criteria.monthlyChargesMin && customer.monthlyCharges < criteria.monthlyChargesMin) return false;
    if (criteria.monthlyChargesMax && customer.monthlyCharges > criteria.monthlyChargesMax) return false;
    if (criteria.tenureMin && customer.tenure < criteria.tenureMin) return false;
    if (criteria.tenureMax && customer.tenure > criteria.tenureMax) return false;
    if (criteria.contractType && customer.contract !== criteria.contractType) return false;
    if (criteria.techSupport && customer.techSupport !== criteria.techSupport) return false;
    if (criteria.internetService && customer.internetService !== criteria.internetService) return false;
    if (criteria.paymentMethod) {
        const allowedMethods = Array.isArray(criteria.paymentMethod)
            ? criteria.paymentMethod
            : [criteria.paymentMethod];
        if (!allowedMethods.includes(customer.paymentMethod)) return false;
    }
    return true;
}

/**
 * Get recommended retention tactics for a customer using ML + Rules
 */
export async function getRecommendedTactics(
    customerData: any,
    churnProbability: number,
    riskLevel: string
) {
    const allTactics = DEFAULT_TACTICS.filter(t => t.isActive);

    const eligibleTactics = allTactics.filter(tactic => {
        if (tactic.targetSegment && tactic.targetSegment !== "All") {
            const customerSegment = determineSegment(customerData);
            if (customerSegment !== tactic.targetSegment) return false;
        }
        return meetsEligibility(customerData, tactic.eligibilityCriteria);
    });

    const scoredTactics = eligibleTactics.map(tactic => {
        let score = 0;
        if (riskLevel === "High") {
            score += tactic.category === TacticCategory.UPGRADE ? 30 : 0;
            score += tactic.category === TacticCategory.ENGAGEMENT ? 25 : 0;
        }
        if (riskLevel === "Medium") {
            score += tactic.category === TacticCategory.DISCOUNT ? 25 : 0;
            score += tactic.category === TacticCategory.SUPPORT ? 20 : 0;
        }
        if (riskLevel === "Low") {
            score += tactic.category === TacticCategory.ENGAGEMENT ? 20 : 0;
            score += tactic.estimatedCost < 50 ? 15 : 0;
        }
        if (customerData.monthlyCharges > 80) {
            score += tactic.category === TacticCategory.DISCOUNT ? 20 : 0;
        }
        if (customerData.contract === "Month-to-month") {
            score += (tactic.name.toLowerCase().includes("contract") ||
                tactic.name.toLowerCase().includes("commitment")) ? 25 : 0;
        }
        if (customerData.techSupport === "No") {
            score += tactic.category === TacticCategory.SUPPORT ? 20 : 0;
        }
        const costEfficiency = 100 / (tactic.estimatedCost || 1);
        score += costEfficiency * 10;

        return {
            ...tactic,
            score,
            confidence: Math.min(score / 100, 0.95),
        };
    });

    return scoredTactics
        .sort((a, b) => b.score - a.score)
        .slice(0, 3);
}

/**
 * Determine customer segment (consistent with routes.ts calculateAnalytics)
 */
function determineSegment(customer: any): string {
    if (customer.tenure > 48 && customer.monthlyCharges > 80) return "VIP";
    if (customer.tenure > 24) return "Loyalist";
    if (customer.tenure < 6) return "New";
    return "Regular";
}

/**
 * Apply a retention tactic to a customer
 */
export async function applyTactic(
    customerId: string | object,
    tacticId: string | object,
    churnProbabilityBefore: number,
    notes?: string
) {
    const application = {
        _id: `app_${Date.now()}`,
        customerId: String(customerId),
        tacticId: String(tacticId),
        appliedAt: new Date(),
        churnProbabilityBefore,
        cost: 0,
        revenueRetained: 0,
        wasSuccessful: null,
        customerResponse: null,
        notes,
    };
    tacticApplications.push(application);

    return {
        success: true,
        message: "Retention tactic applied successfully",
        applicationId: application._id,
    };
}

/**
 * Update tactic application outcome
 */
export async function updateTacticOutcome(
    applicationId: string | object,
    outcome: {
        wasSuccessful: boolean;
        customerResponse: string;
        actualCost?: number;
        churnProbabilityAfter?: number;
    }
) {
    const app = tacticApplications.find(a => a._id === String(applicationId));
    if (app) {
        app.wasSuccessful = outcome.wasSuccessful;
        app.customerResponse = outcome.customerResponse;
        app.cost = outcome.actualCost;
        app.churnProbabilityAfter = outcome.churnProbabilityAfter;
    }
    return { success: true };
}

/**
 * Get success rate statistics for all tactics
 */
export async function getTacticSuccessRates() {
    const tacticsWithStats = DEFAULT_TACTICS.map(tactic => {
        const applications = tacticApplications.filter(a => String(a.tacticId) === String(tactic.id));
        const total = applications.length;
        const successful = applications.filter((a: any) => a.wasSuccessful === true).length;
        const totalCost = applications.reduce((sum: number, a: any) => sum + (Number(a.cost) || 0), 0);
        const totalRevenue = applications
            .filter((a: any) => a.wasSuccessful)
            .reduce((sum: number, a: any) => sum + (Number(a.revenueRetained) || 0), 0);

        return {
            ...tactic,
            totalApplications: total,
            successfulApplications: successful,
            successRate: total > 0 ? (successful / total) * 100 : 0,
            totalCost,
            totalRevenueRetained: totalRevenue,
            roi: totalCost > 0 ? ((totalRevenue - totalCost) / totalCost) * 100 : 0,
        };
    });

    return {
        tactics: tacticsWithStats,
        summary: {
            totalTactics: DEFAULT_TACTICS.length,
            totalApplications: tacticsWithStats.reduce((sum, t) => sum + t.totalApplications, 0),
            overallSuccessRate:
                tacticsWithStats.reduce((sum, t) => sum + t.successfulApplications, 0) /
                Math.max(tacticsWithStats.reduce((sum, t) => sum + t.totalApplications, 0), 1) *
                100,
        },
    };
}
