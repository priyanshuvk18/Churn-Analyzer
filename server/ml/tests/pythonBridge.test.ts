import assert from "node:assert/strict";
import { test } from "node:test";

import {
    predictCustomer,
    predictCustomers,
    toLegacyRiskLevel,
    MLInferenceError,
} from "../pythonBridge";

const customer = {
    gender: "Female",
    seniorCitizen: 0,
    partner: "Yes",
    dependents: "No",
    tenure: 1,
    phoneService: "No",
    multipleLines: "No phone service",
    internetService: "DSL",
    onlineSecurity: "No",
    onlineBackup: "Yes",
    deviceProtection: "No",
    techSupport: "No",
    streamingTV: "No",
    streamingMovies: "No",
    contract: "Month-to-month",
    paperlessBilling: "Yes",
    paymentMethod: "Electronic check",
    monthlyCharges: 29.85,
    totalCharges: 29.85,
};

test("Single customer prediction", async () => {

    const result = await predictCustomer(customer);

    assert.equal(result.model, "xgboost");
    assert.equal(result.pipeline_version, "2.0.0");

    assert.ok(result.churn_probability >= 0);
    assert.ok(result.churn_probability <= 1);

    console.log("Prediction:", result);
});

test("Batch prediction", async () => {

    const results = await predictCustomers([
        customer,
        customer,
        customer,
    ]);

    assert.equal(results.length, 3);
    assert.deepEqual(results[0], results[1]);
    assert.deepEqual(results[1], results[2]);
});

test("SHAP explanation", async () => {

    const result = await predictCustomer(
        customer,
        true,
    );

    assert.equal(result.additivity_verified, true);

    assert.equal(
        result.feature_contributions?.length,
        19,
    );

    console.log(
        "Top risk factors:",
        result.top_risk_factors,
    );
});

test("Missing feature rejection", async () => {

    await assert.rejects(
        () => predictCustomer({}),
        (error: unknown) =>
            error instanceof MLInferenceError &&
            error.code === "VALIDATION_ERROR",
    );
});

test("Invalid category rejection", async () => {

    await assert.rejects(
        () => predictCustomer({
            ...customer,
            contract: "Invalid contract",
        }),
        (error: unknown) =>
            error instanceof MLInferenceError &&
            error.code === "VALIDATION_ERROR",
    );
});

test("Invalid numeric rejection", async () => {

    await assert.rejects(
        () => predictCustomer({
            ...customer,
            tenure: -10,
        }),
        (error: unknown) =>
            error instanceof MLInferenceError &&
            error.code === "VALIDATION_ERROR",
    );
});

test("Empty batch rejection", async () => {

    await assert.rejects(
        () => predictCustomers([]),
        MLInferenceError,
    );
});

test("Legacy risk compatibility", () => {

    assert.equal(toLegacyRiskLevel("LOW"), "Low");
    assert.equal(toLegacyRiskLevel("MEDIUM"), "Medium");
    assert.equal(toLegacyRiskLevel("HIGH"), "High");
    assert.equal(toLegacyRiskLevel("CRITICAL"), "High");
});
