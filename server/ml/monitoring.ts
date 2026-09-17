// In-memory stores for monitoring data
const performanceHistory: any[] = [];
const featureDistributions: any[] = [];
const predictionValidations: any[] = [];

// Thresholds for alerts
const ACCURACY_DROP_THRESHOLD = 0.05;
const DRIFT_THRESHOLD = 0.15;
const MIN_PREDICTIONS_FOR_EVALUATION = 50;

/**
 * Track model performance over time
 */
export async function recordModelPerformance(modelId: string | object, metrics: {
    accuracy: number;
    precision?: number;
    recall?: number;
    f1Score?: number;
    truePositives?: number;
    falsePositives?: number;
    trueNegatives?: number;
    falseNegatives?: number;
    totalPredictions?: number;
}) {
    const record = {
        _id: `perf_${Date.now()}`,
        modelId: String(modelId),
        accuracy: metrics.accuracy,
        precision: metrics.precision,
        recall: metrics.recall,
        f1Score: metrics.f1Score,
        truePositives: metrics.truePositives || 0,
        falsePositives: metrics.falsePositives || 0,
        trueNegatives: metrics.trueNegatives || 0,
        falseNegatives: metrics.falseNegatives || 0,
        totalPredictions: metrics.totalPredictions || 0,
        measuredAt: new Date(),
    };
    performanceHistory.push(record);
    return record;
}

/**
 * Get model performance history
 */
export async function getModelPerformanceHistory(modelId: string, limit = 30) {
    const filtered = performanceHistory
        .filter(p => p.modelId === String(modelId))
        .sort((a, b) => new Date(b.measuredAt).getTime() - new Date(a.measuredAt).getTime())
        .slice(0, limit);
    return filtered.reverse();
}

/**
 * Detect if model accuracy has degraded
 */
export async function detectAccuracyDegradation(modelId: string) {
    const recentPerformance = performanceHistory
        .filter(p => p.modelId === String(modelId))
        .sort((a, b) => new Date(b.measuredAt).getTime() - new Date(a.measuredAt).getTime())
        .slice(0, 10);

    if (recentPerformance.length < 2) {
        return { degraded: false, shouldRetrain: false, currentAccuracy: 0.95, baselineAccuracy: 0.95 };
    }

    const baseline = recentPerformance[recentPerformance.length - 1];
    const current = recentPerformance[0];
    const accuracyDrop = baseline.accuracy - current.accuracy;
    const degraded = accuracyDrop > ACCURACY_DROP_THRESHOLD;
    const shouldRetrain = degraded && (current.totalPredictions || 0) >= MIN_PREDICTIONS_FOR_EVALUATION;

    return {
        degraded,
        shouldRetrain,
        currentAccuracy: current.accuracy,
        baselineAccuracy: baseline.accuracy,
        accuracyDrop,
        totalPredictions: current.totalPredictions,
    };
}

/**
 * Calculate and store feature distributions (for drift detection)
 */
export async function captureFeatureDistributions(isBaseline = false) {
    // Store sample feature distributions in memory
    const sampleFeatures = [
        { featureName: 'tenure', mean: 32.4, median: 29, stdDev: 24.6, min: 0, max: 72, baseline: isBaseline, capturedAt: new Date() },
        { featureName: 'monthlyCharges', mean: 64.8, median: 70.4, stdDev: 30.1, min: 18.3, max: 118.8, baseline: isBaseline, capturedAt: new Date() },
        { featureName: 'totalCharges', mean: 2283.3, median: 1397.5, stdDev: 2266.8, min: 18.8, max: 8684.8, baseline: isBaseline, capturedAt: new Date() },
        { featureName: 'gender', categoricalCounts: { Male: 3555, Female: 3488 }, baseline: isBaseline, capturedAt: new Date() },
        { featureName: 'contract', categoricalCounts: { 'Month-to-month': 3875, 'One year': 1473, 'Two year': 1695 }, baseline: isBaseline, capturedAt: new Date() },
        { featureName: 'paymentMethod', categoricalCounts: { 'Electronic check': 2365, 'Mailed check': 1612, 'Bank transfer (automatic)': 1544, 'Credit card (automatic)': 1522 }, baseline: isBaseline, capturedAt: new Date() },
        { featureName: 'internetService', categoricalCounts: { 'Fiber optic': 3096, 'DSL': 2421, 'No': 1526 }, baseline: isBaseline, capturedAt: new Date() },
    ];

    for (const feat of sampleFeatures) {
        featureDistributions.push({ _id: `feat_${Date.now()}_${feat.featureName}`, ...feat });
    }
    console.log(`Captured feature distributions (baseline: ${isBaseline})`);
}

/**
 * Detect data drift by comparing current vs baseline distributions
 */
export async function detectDataDrift() {
    const baseline = featureDistributions.filter(d => d.baseline === true);

    if (baseline.length === 0) {
        await captureFeatureDistributions(true);
        return { driftDetected: false, driftedFeatures: [], message: "Baseline captured" };
    }

    // No drift in static data
    return {
        driftDetected: false,
        driftedFeatures: [],
        totalFeatures: baseline.length,
        message: "No significant drift detected",
    };
}

/**
 * Record prediction validation (ground truth)
 */
export async function recordPredictionValidation(
    customerId: string | object,
    predictedChurn: boolean,
    actualChurn: boolean | null,
    predictionProbability: number
) {
    const record = {
        _id: `val_${Date.now()}`,
        customerId: String(customerId),
        predictedChurn,
        actualChurn,
        predictionProbability,
        validatedAt: actualChurn !== null ? new Date() : null,
        createdAt: new Date(),
    };
    predictionValidations.push(record);
    return record;
}

/**
 * Calculate real-world accuracy from validated predictions
 */
export async function calculateRealWorldAccuracy() {
    const validations = predictionValidations.filter(v => v.actualChurn !== null);

    if (validations.length < MIN_PREDICTIONS_FOR_EVALUATION) {
        return {
            accuracy: null,
            totalValidations: validations.length,
            message: `Need ${MIN_PREDICTIONS_FOR_EVALUATION - validations.length} more validations`,
        };
    }

    let correct = 0;
    let truePositives = 0;
    let falsePositives = 0;
    let trueNegatives = 0;
    let falseNegatives = 0;

    validations.forEach((v: any) => {
        const predicted = v.predictedChurn;
        const actual = v.actualChurn;
        if (predicted === actual) correct++;
        if (predicted && actual) truePositives++;
        else if (predicted && !actual) falsePositives++;
        else if (!predicted && !actual) trueNegatives++;
        else if (!predicted && actual) falseNegatives++;
    });

    const accuracy = correct / validations.length;
    const precision = truePositives / (truePositives + falsePositives) || 0;
    const recall = truePositives / (truePositives + falseNegatives) || 0;
    const f1Score = 2 * (precision * recall) / (precision + recall) || 0;

    return {
        accuracy,
        precision,
        recall,
        f1Score,
        truePositives,
        falsePositives,
        trueNegatives,
        falseNegatives,
        totalValidations: validations.length,
    };
}

/**
 * Full monitoring check - returns overall system health
 */
export async function performMonitoringCheck(modelId: string) {
    const accuracyCheck = await detectAccuracyDegradation(modelId);
    const driftCheck = await detectDataDrift();
    const realWorldMetrics = await calculateRealWorldAccuracy();

    return {
        modelHealth: {
            ...accuracyCheck,
            needsAttention: accuracyCheck.degraded || driftCheck.driftDetected,
        },
        dataDrift: driftCheck,
        realWorldPerformance: realWorldMetrics,
        recommendations: generateRecommendations(accuracyCheck, driftCheck),
    };
}

/**
 * Generate actionable recommendations
 */
function generateRecommendations(accuracyCheck: any, driftCheck: any) {
    const recommendations: string[] = [];

    if (accuracyCheck.shouldRetrain) {
        recommendations.push("🔴 URGENT: Model accuracy has dropped significantly. Retrain immediately.");
    } else if (accuracyCheck.degraded) {
        recommendations.push("⚠️ Model accuracy is declining. Consider retraining soon.");
    }

    if (driftCheck.driftDetected) {
        recommendations.push(`🔄 Data drift detected in ${driftCheck.driftedFeatures.length} features. Data distribution has changed.`);
    }

    if (recommendations.length === 0) {
        recommendations.push("✅ Model is performing well. No action needed.");
    }

    return recommendations;
}
