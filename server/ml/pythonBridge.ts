import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";

export type RiskLevel =
    | "LOW"
    | "MEDIUM"
    | "HIGH"
    | "CRITICAL";

export interface FeatureContribution {
    feature: string;
    value: string | number;
    shap_value: number;
    impact_percentage_points: number;
    direction:
        | "INCREASES_RISK"
        | "DECREASES_RISK"
        | "NEUTRAL";
}

export interface MLPrediction {
    churn_probability: number;
    churn_prediction: 0 | 1;
    risk_level: RiskLevel;
    priority: number;
    recommended_action: string;
    decision_threshold: number;
    model: string;
    pipeline_version: string;
    calibration_method?: string;
    explanation_method?: string;
    baseline_probability?: number;
    reconstructed_probability?: number;
    additivity_verified?: boolean;
    top_risk_factors?: FeatureContribution[];
    top_protective_factors?: FeatureContribution[];
    feature_contributions?: FeatureContribution[];
}

export class MLInferenceError extends Error {

    constructor(
        public readonly code: string,
        message: string,
    ) {
        super(message);
        this.name = "MLInferenceError";
    }
}

const FEATURES = [
    "gender",
    "seniorCitizen",
    "partner",
    "dependents",
    "tenure",
    "phoneService",
    "multipleLines",
    "internetService",
    "onlineSecurity",
    "onlineBackup",
    "deviceProtection",
    "techSupport",
    "streamingTV",
    "streamingMovies",
    "contract",
    "paperlessBilling",
    "paymentMethod",
    "monthlyCharges",
    "totalCharges",
] as const;

function resolvePython(): string {

    const configured = process.env.PYTHON_EXECUTABLE?.trim();

    if (configured) {
        return configured;
    }

    const root = process.cwd();

    const localPython =
        process.platform === "win32"
            ? path.join(root, ".venv", "Scripts", "python.exe")
            : path.join(root, ".venv", "bin", "python");

    if (existsSync(localPython)) {
        return localPython;
    }

    return process.platform === "win32"
        ? "python"
        : "python3";
}

function extractFeatures(
    customer: Record<string, unknown>,
): Record<string, unknown> {

    if (!customer || typeof customer !== "object") {
        throw new MLInferenceError(
            "VALIDATION_ERROR",
            "Invalid customer object",
        );
    }

    const features: Record<string, unknown> = {};

    for (const feature of FEATURES) {

        const value = customer[feature];

        if (value === undefined || value === null) {
            throw new MLInferenceError(
                "VALIDATION_ERROR",
                `Missing feature: ${feature}`,
            );
        }

        features[feature] = value;
    }

    return features;
}

function validatePrediction(
    value: unknown,
): MLPrediction {

    if (!value || typeof value !== "object") {
        throw new MLInferenceError(
            "INVALID_RESPONSE",
            "Invalid prediction response",
        );
    }

    const prediction = value as MLPrediction;

    const probability = prediction.churn_probability;
    const threshold = prediction.decision_threshold;

    if (
        typeof probability !== "number" ||
        !Number.isFinite(probability) ||
        probability < 0 ||
        probability > 1
    ) {
        throw new MLInferenceError(
            "INVALID_RESPONSE",
            "Invalid churn probability",
        );
    }

    if (
        typeof threshold !== "number" ||
        !Number.isFinite(threshold) ||
        threshold <= 0 ||
        threshold >= 1
    ) {
        throw new MLInferenceError(
            "INVALID_RESPONSE",
            "Invalid decision threshold",
        );
    }

    if (
        prediction.churn_prediction !==
        Number(probability >= threshold)
    ) {
        throw new MLInferenceError(
            "INVALID_RESPONSE",
            "Inconsistent churn prediction",
        );
    }

    if (
        !["LOW", "MEDIUM", "HIGH", "CRITICAL"]
            .includes(prediction.risk_level)
    ) {
        throw new MLInferenceError(
            "INVALID_RESPONSE",
            "Invalid risk level",
        );
    }

    if (
        prediction.model !== "xgboost" ||
        prediction.pipeline_version !== "2.0.0"
    ) {
        throw new MLInferenceError(
            "INVALID_RESPONSE",
            "Unexpected model metadata",
        );
    }

    return prediction;
}

async function invokePython(
    payload: Record<string, unknown>,
): Promise<any> {

    const input = JSON.stringify(payload);

    return new Promise((resolve, reject) => {

        const child = spawn(
            resolvePython(),
            ["-m", "server.ml.pipeline.inference"],
            {
                cwd: process.cwd(),
                shell: false,
                windowsHide: true,
                stdio: ["pipe", "pipe", "pipe"],
                env: {
                    ...process.env,
                    PYTHONUTF8: "1",
                    PYTHONUNBUFFERED: "1",
                },
            },
        );

        let stdout = "";
        let stderr = "";
        let settled = false;

        const fail = (error: Error) => {

            if (settled) return;

            settled = true;
            clearTimeout(timer);
            reject(error);
        };

        const succeed = (response: unknown) => {

            if (settled) return;

            settled = true;
            clearTimeout(timer);
            resolve(response);
        };

        const timer = setTimeout(() => {

            fail(new MLInferenceError(
                "TIMEOUT",
                "ML inference exceeded the time limit",
            ));

            child.kill();

        }, 120_000);

        child.stdout.setEncoding("utf8");
        child.stderr.setEncoding("utf8");

        child.stdout.on("data", (chunk: string) => {

            stdout += chunk;

            if (stdout.length > 10_000_000) {

                fail(new MLInferenceError(
                    "OUTPUT_LIMIT",
                    "ML response exceeded size limit",
                ));

                child.kill();
            }
        });

        child.stderr.on("data", (chunk: string) => {
            stderr = (stderr + chunk).slice(-8000);
        });

        child.on("error", (err) => {

            const pythonCmd = resolvePython();
            const isNotFound = (err as NodeJS.ErrnoException)?.code === "ENOENT";

            fail(new MLInferenceError(
                "PROCESS_ERROR",
                isNotFound
                    ? `Python executable not found: ${pythonCmd}. Set PYTHON_EXECUTABLE or install Python 3.12.`
                    : `Unable to start Python inference (${pythonCmd}): ${err.message}`,
            ));
        });

        child.stdin.on("error", () => {

            fail(new MLInferenceError(
                "INPUT_ERROR",
                "Unable to send data to Python",
            ));

            child.kill();
        });

        child.on("close", (code) => {

            if (settled) return;

            try {

                const response = JSON.parse(stdout);

                if (
                    code !== 0 ||
                    response.success !== true
                ) {

                    if (stderr.trim()) {
                        console.error(
                            "ML process diagnostic:",
                            { exitCode: code, stderr: stderr.trim() },
                        );
                    }

                    fail(new MLInferenceError(
                        response.error?.code ||
                            "INFERENCE_ERROR",
                        response.error?.message ||
                            "ML prediction failed",
                    ));

                    return;
                }

                succeed(response);

            } catch {

                const diag = stderr.trim();
                console.error(
                    "ML process returned invalid JSON",
                    { exitCode: code, stderr: diag },
                );

                const missingDepMatch = diag.match(/ModuleNotFoundError: No module named '([^']+)'/);
                if (missingDepMatch) {
                    fail(new MLInferenceError(
                        "MISSING_DEPENDENCY",
                        `Missing Python dependency: ${missingDepMatch[1]}. Install server/ml/requirements.runtime.txt.`,
                    ));
                    return;
                }

                if (diag.includes("Scikit-learn version mismatch")) {
                    fail(new MLInferenceError(
                        "ENVIRONMENT_MISMATCH",
                        "Python scikit-learn version does not match the trained model artifact.",
                    ));
                    return;
                }

                if (diag.includes("Dataset not found")) {
                    fail(new MLInferenceError(
                        "MISSING_DATASET",
                        "Explainability dataset (server/ml/data/processed/telco_churn_clean.csv) is missing.",
                    ));
                    return;
                }

                fail(new MLInferenceError(
                    "INVALID_RESPONSE",
                    "Invalid response from Python",
                ));
            }
        });

        child.stdin.end(input, "utf8");
    });
}

export async function predictCustomer(
    customer: Record<string, unknown>,
    explain = false,
): Promise<MLPrediction> {

    const response = await invokePython({
        customer: extractFeatures(customer),
        explain,
    });

    return validatePrediction(response.prediction);
}

export async function predictCustomers(
    customers: Record<string, unknown>[],
): Promise<MLPrediction[]> {

    if (
        !Array.isArray(customers) ||
        customers.length === 0 ||
        customers.length > 1000
    ) {
        throw new MLInferenceError(
            "VALIDATION_ERROR",
            "Batch size must be between 1 and 1000",
        );
    }

    const response = await invokePython({
        customers: customers.map(extractFeatures),
    });

    if (
        !Array.isArray(response.predictions) ||
        response.predictions.length !== customers.length
    ) {
        throw new MLInferenceError(
            "INVALID_RESPONSE",
            "Invalid batch prediction response",
        );
    }

    return response.predictions.map(validatePrediction);
}

export function toLegacyRiskLevel(
    risk: RiskLevel,
): "Low" | "Medium" | "High" {

    switch (risk) {

        case "CRITICAL":
        case "HIGH":
            return "High";

        case "MEDIUM":
            return "Medium";

        case "LOW":
            return "Low";
    }
}
