import assert from "node:assert/strict";
import { test } from "node:test";

import {
    buildPredictionInsights,
} from "../predictionInsights";

import type {
    MLPrediction,
    FeatureContribution,
} from "../pythonBridge";

const factor: FeatureContribution = {
    feature: "contract",
    value: "Month-to-month",
    shap_value: 0.12,
    impact_percentage_points: 12,
    direction: "INCREASES_RISK",
};

const base: MLPrediction = {
    churn_probability: 0.68,
    churn_prediction: 1,
    risk_level: "HIGH",
    priority: 3,
    recommended_action: "Priority retention intervention",
    decision_threshold: 0.13,
    model: "xgboost",
    pipeline_version: "2.0.0",
    feature_contributions: [factor],
    top_risk_factors: [factor],
    top_protective_factors: [],
};

test("Preserves real SHAP impact", () => {

    const result = buildPredictionInsights(base);

    assert.equal(result.explanation[0].impact, 0.12);

    assert.equal(
        result.explanation[0].impactPercentagePoints,
        12
    );
});

test("Generates feature-based retention strategy", () => {

    const result = buildPredictionInsights(base);

    assert.equal(
        result.strategy?.name,
        "Contract Flexibility"
    );
});

test("Low risk does not trigger retention offer", () => {

    const result = buildPredictionInsights({
        ...base,
        churn_probability: 0.05,
        churn_prediction: 0,
        risk_level: "LOW",
        priority: 1,
    });

    assert.equal(result.strategy, undefined);
});

test("Insights are deterministic", () => {

    assert.deepEqual(
        buildPredictionInsights(base),
        buildPredictionInsights(base)
    );
});

test("Does not invent missing feature contributions", () => {

    const result = buildPredictionInsights({
        ...base,
        feature_contributions: [],
        top_risk_factors: [],
    });

    assert.equal(result.explanation.length, 0);
});

test("Avoids demographic-based retention actions", () => {

    const result = buildPredictionInsights({
        ...base,
        top_risk_factors: [{
            ...factor,
            feature: "gender",
            value: "Female",
        }],
    });

    assert.equal(
        result.strategy?.name,
        "Customer Satisfaction Review"
    );
});

test("Explanation contains actual model probability", () => {

    const result = buildPredictionInsights(base);

    assert.ok(
        result.aiInsight.includes("68.0%")
    );
});

test("Explanation does not claim causation", () => {

    const result = buildPredictionInsights(base);

    assert.ok(
        result.detailedExplanation.includes(
            "not confirmed causes"
        )
    );
});
