import { z } from "zod";

export * from "./models/auth";

// ============================================
// TYPESCRIPT INTERFACES FOR TYPE SAFETY
// ============================================

export interface ICustomer {
  id?: string | number;
  _id?: string | number;
  userId: number;
  gender?: string;
  seniorCitizen?: number;
  partner?: string;
  dependents?: string;
  tenure?: number;
  phoneService?: string;
  multipleLines?: string;
  internetService?: string;
  onlineSecurity?: string;
  onlineBackup?: string;
  deviceProtection?: string;
  techSupport?: string;
  streamingTV?: string;
  streamingMovies?: string;
  contract?: string;
  paperlessBilling?: string;
  paymentMethod?: string;
  monthlyCharges?: number;
  totalCharges?: number;
  churn?: boolean;
  prediction?: boolean;
  predictionProbability?: number;
  riskLevel?: string;
  segment?: string;
  churnCost?: number;
  alertLevel?: string;
  age?: number;
  income?: number;
  usage?: number;
  createdAt?: Date | string;
}

export interface IModel {
  id?: string | number;
  _id?: string | number;
  userId: number;
  name: string;
  type: string;
  accuracy?: number;
  precision?: number;
  recall?: number;
  f1Score?: number;
  features?: string[];
  filePath: string;
  isActive?: boolean;
  createdAt?: Date | string;
}

export interface IRetentionStrategy {
  churnReasonCategory: string;
  strategy: string;
  actionItem: string;
}

export interface IModelPerformance {
  modelId: string;
  accuracy: number;
  precision?: number;
  recall?: number;
  f1Score?: number;
  truePositives?: number;
  falsePositives?: number;
  trueNegatives?: number;
  falseNegatives?: number;
  totalPredictions?: number;
  measuredAt?: Date;
}

export interface IFeatureDistribution {
  featureName: string;
  mean?: number;
  median?: number;
  stdDev?: number;
  min?: number;
  max?: number;
  categoricalCounts?: Record<string, number>;
  baseline?: boolean;
  capturedAt?: Date;
}

export interface IPredictionValidation {
  customerId: string;
  predictedChurn: boolean;
  actualChurn?: boolean;
  predictionProbability?: number;
  validatedAt?: Date;
  createdAt?: Date;
}

export interface IRetentionTactic {
  id?: number;
  _id?: number;
  name: string;
  category: string;
  description: string;
  estimatedCost?: number;
  targetSegment?: string;
  eligibilityCriteria?: Record<string, any>;
  isActive?: boolean;
  createdAt?: Date;
}

export interface ITacticApplication {
  customerId: string;
  tacticId: string;
  appliedAt?: Date;
  churnProbabilityBefore?: number;
  churnProbabilityAfter?: number;
  wasSuccessful?: boolean;
  customerResponse?: string;
  cost?: number;
  revenueRetained?: number;
  followUpDate?: Date;
  notes?: string;
}

export interface IABTest {
  name: string;
  description?: string;
  tacticAId: string;
  tacticBId: string;
  startDate?: Date;
  endDate?: Date;
  isActive?: boolean;
  tacticAApplications?: number;
  tacticBApplications?: number;
  tacticASuccesses?: number;
  tacticBSuccesses?: number;
}

export interface IEmailCampaign {
  customerId: string;
  tacticId?: string;
  subject: string;
  emailBody: string;
  sentAt?: Date;
  openedAt?: Date;
  clickedAt?: Date;
  respondedAt?: Date;
  status?: string;
}

// ============================================
// ZOD VALIDATION SCHEMAS
// ============================================

export const insertCustomerSchema = z.object({
  userId: z.number(),
  gender: z.string().optional(),
  seniorCitizen: z.number().optional(),
  partner: z.string().optional(),
  dependents: z.string().optional(),
  tenure: z.number().optional(),
  phoneService: z.string().optional(),
  multipleLines: z.string().optional(),
  internetService: z.string().optional(),
  onlineSecurity: z.string().optional(),
  onlineBackup: z.string().optional(),
  deviceProtection: z.string().optional(),
  techSupport: z.string().optional(),
  streamingTV: z.string().optional(),
  streamingMovies: z.string().optional(),
  contract: z.string().optional(),
  paperlessBilling: z.string().optional(),
  paymentMethod: z.string().optional(),
  monthlyCharges: z.number().optional(),
  totalCharges: z.number().optional(),
  churn: z.boolean().optional(),
  prediction: z.boolean().optional(),
  predictionProbability: z.number().optional(),
  riskLevel: z.string().optional(),
  segment: z.string().optional(),
  churnCost: z.number().optional(),
  alertLevel: z.string().optional(),
  age: z.number().optional(),
  income: z.number().optional(),
  usage: z.number().optional(),
});

export const insertModelSchema = z.object({
  userId: z.number(),
  name: z.string().min(1),
  type: z.string().min(1),
  accuracy: z.number().optional(),
  precision: z.number().optional(),
  recall: z.number().optional(),
  f1Score: z.number().optional(),
  features: z.array(z.string()).optional(),
  filePath: z.string().min(1),
  isActive: z.boolean().optional(),
});

// Export type aliases for backward compatibility
export type InsertCustomer = z.infer<typeof insertCustomerSchema>;
export type InsertModel = z.infer<typeof insertModelSchema>;

// Request/Response Types
export type PredictRequest = InsertCustomer;
export type PredictResponse = {
  prediction: boolean;
  probability: number;
  riskLevel: "Low" | "Medium" | "High";
  explanation: { feature: string; impact: number; value: any }[];
  strategy?: { name: string; action: string };
  aiInsight?: string;
  detailedExplanation?: string;
  segment?: string;
  churnCost?: number;
  alertLevel?: string;
};

export type DashboardStats = {
  totalCustomers: number;
  churnRate: number;
  highRiskCount: number;
  revenueAtRisk: number;
  totalChurnCost: number;
  segments: { name: string; value: number }[];
};
