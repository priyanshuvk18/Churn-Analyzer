import { z } from 'zod';
import { insertCustomerSchema, type ICustomer, insertModelSchema, type IModel, type IRetentionStrategy } from './schema';

const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
};

export const api = {
  customers: {
    list: {
      method: 'GET' as const,
      path: '/api/customers' as const,
      responses: {
        200: z.array(z.custom<ICustomer>()),
      },
    },
    search: {
      method: 'GET' as const,
      path: '/api/customers/search' as const,
      responses: {
        200: z.array(z.custom<ICustomer>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/customers' as const,
      input: insertCustomerSchema,
      responses: {
        201: z.custom<ICustomer>(),
        400: errorSchemas.validation,
      },
    },
    get: {
      method: 'GET' as const,
      path: '/api/customers/:id' as const,
      responses: {
        200: z.custom<ICustomer>(),
        404: errorSchemas.notFound,
      },
    },
    predict: {
      method: 'POST' as const,
      path: '/api/predict' as const,
      input: insertCustomerSchema,
      responses: {
        200: z.object({
          prediction: z.boolean(),
          probability: z.number(),
          riskLevel: z.enum(['Low', 'Medium', 'High']),
          explanation: z.array(z.object({
            feature: z.string(),
            impact: z.number(),
            value: z.any(),
            featureKey: z.string().optional(),
            direction: z.string().optional(),
            impactPercentagePoints: z.number().optional()
          })),
          strategy: z.object({
            name: z.string(),
            action: z.string()
          }).optional(),
          aiInsight: z.string().optional(),
          detailedExplanation: z.string().optional(),
          segment: z.string().optional(),
          churnCost: z.number().optional(),
          alertLevel: z.string().optional(),
          customerId: z.number().optional(),
          model: z.string().optional(),
          pipelineVersion: z.string().optional(),
          decisionThreshold: z.number().optional(),
          detailedRiskLevel: z.enum([
            "LOW", "MEDIUM", "HIGH", "CRITICAL"
          ]).optional(),
          priority: z.number().optional(),
          recommendedAction: z.string().optional(),
          explanationMethod: z.string().optional(),
          baselineProbability: z.number().optional(),
          reconstructedProbability: z.number().optional(),
          additivityVerified: z.boolean().optional(),
          featureContributions: z.array(z.object({
            feature: z.string(),
            featureKey: z.string(),
            value: z.any(),
            impact: z.number(),
            direction: z.string(),
            impactPercentagePoints: z.number()
          })).optional(),
          topRiskFactors: z.array(z.any()).optional(),
          topProtectiveFactors: z.array(z.any()).optional()
        }),
        500: errorSchemas.internal
      }
    }
  },
  assistant: {
    method: 'POST' as const,
    path: '/api/assistant' as const,
    input: z.object({
      message: z.string(),
      context: z.any().optional()
    }),
    responses: {
      200: z.object({
        reply: z.string()
      }),
      500: errorSchemas.internal
    }
  },
  models: {
    list: {
      method: 'GET' as const,
      path: '/api/models' as const,
      responses: {
        200: z.array(z.custom<IModel>()),
      },
    },
    train: {
      method: 'POST' as const,
      path: '/api/models/train' as const,
      input: z.object({
        algorithm: z.enum(['LogisticRegression', 'RandomForest', 'XGBoost', 'Trend Model', 'Gemma-3-4b']),
      }),
      responses: {
        200: z.custom<IModel>(),
        500: errorSchemas.internal
      }
    },
    active: {
      method: 'GET' as const,
      path: '/api/models/active' as const,
      responses: {
        200: z.custom<IModel>().nullable(),
      }
    }
  },
  dashboard: {
    stats: {
      method: 'GET' as const,
      path: '/api/stats' as const,
      responses: {
        200: z.object({
          totalCustomers: z.number(),
          churnRate: z.number(),
          highRiskCount: z.number(),
          revenueAtRisk: z.number(),
          totalChurnCost: z.number(),
          segments: z.array(z.object({
            name: z.string(),
            value: z.number()
          })),
          recentPredictions: z.array(z.any())
        })
      }
    }
  },
  upload: {
    csv: {
      method: 'POST' as const,
      path: '/api/upload' as const,
      responses: {
        200: z.object({
          message: z.string(),
          count: z.number()
        }),
        400: errorSchemas.validation
      }
    }
  }
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
