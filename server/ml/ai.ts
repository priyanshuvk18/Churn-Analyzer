
import OpenAI from "openai";
import { GoogleGenerativeAI } from "@google/generative-ai";

const getGeminiKey = () => process.env.GEMINI_API_KEY;
const getOpenAIKey = () => process.env.OPENAI_API_KEY;

const hasGemini = () => {
    const key = getGeminiKey();
    return !!(key && key.trim() !== "");
};
const hasOpenAI = () => {
    const key = getOpenAIKey();
    return !!(key && key.trim() !== "");
};

function getGemini() {
    const key = getGeminiKey();
    if (!key) return null;
    return new GoogleGenerativeAI(key);
}

function getOpenAI() {
    const key = getOpenAIKey();
    if (!key) return null;
    return new OpenAI({ apiKey: key });
}

export async function runRandomForestPrediction(customerData: any): Promise<string | null> {
    const { spawn } = await import("child_process");
    const path = await import("path");
    
    return new Promise((resolve) => {
        try {
            const modelPath = path.join(process.cwd(), "server", "ml", "trained_rf_model.pkl");
            // Define expected features to match training list
            const features = {
                gender: customerData.gender || "Female",
                seniorcitizen: customerData.seniorCitizen || 0,
                partner: customerData.partner || "No",
                dependents: customerData.dependents || "No",
                tenure: customerData.tenure || 0,
                phoneservice: customerData.phoneService || "No",
                multiplelines: customerData.multipleLines || "No",
                internetservice: customerData.internetService || "No",
                onlinesecurity: customerData.onlineSecurity || "No",
                onlinebackup: customerData.onlineBackup || "No",
                deviceprotection: customerData.deviceProtection || "No",
                techsupport: customerData.techSupport || "No",
                streamingtv: customerData.streamingTV || "No",
                streamingmovies: customerData.streamingMovies || "No",
                contract: customerData.contract || "Month-to-month",
                paperlessbilling: customerData.paperlessBilling || "No",
                paymentmethod: customerData.paymentMethod || "Electronic check",
                monthlycharges: customerData.monthlyCharges || 0,
                totalcharges: customerData.totalCharges || 0
            };

            const pyProcess = spawn("python3", [
                path.join(process.cwd(), "server", "ml", "predict.py"),
                modelPath,
                JSON.stringify(features)
            ]);

            let output = "";
            pyProcess.stdout.on("data", (data) => { output += data.toString(); });
            pyProcess.on("close", (code) => {
                if (code === 0) {
                    try {
                        const res = JSON.parse(output);
                        const explanation = res.explanation.map((e: any) => `${e.feature} (${e.value})`).join(", ");
                        resolve(`Local RF Model Analysis:\nProbability of churn is ${(res.probability * 100).toFixed(1)}%.\nKey Risk Factors: ${explanation}`);
                    } catch (e) { resolve(null); }
                } else { resolve(null); }
            });
        } catch (e) { resolve(null); }
    });
}

export async function getRawRandomForestPrediction(customerData: any): Promise<any | null> {
    const { spawn } = await import("child_process");
    const path = await import("path");
    
    return new Promise((resolve) => {
        try {
            const modelPath = path.join(process.cwd(), "server", "ml", "trained_rf_model.pkl");
            const features = {
                gender: customerData.gender || "Female",
                seniorcitizen: customerData.seniorCitizen || 0,
                partner: customerData.partner || "No",
                dependents: customerData.dependents || "No",
                tenure: customerData.tenure || 0,
                phoneservice: customerData.phoneService || "No",
                multiplelines: customerData.multipleLines || "No",
                internetservice: customerData.internetService || "No",
                onlinesecurity: customerData.onlineSecurity || "No",
                onlinebackup: customerData.onlineBackup || "No",
                deviceprotection: customerData.deviceProtection || "No",
                techsupport: customerData.techSupport || "No",
                streamingtv: customerData.streamingTV || "No",
                streamingmovies: customerData.streamingMovies || "No",
                contract: customerData.contract || "Month-to-month",
                paperlessbilling: customerData.paperlessBilling || "No",
                paymentmethod: customerData.paymentMethod || "Electronic check",
                monthlycharges: customerData.monthlyCharges || 0,
                totalcharges: customerData.totalCharges || 0
            };

            const pyProcess = spawn("python3", [
                path.join(process.cwd(), "server", "ml", "predict.py"),
                modelPath,
                JSON.stringify(features)
            ]);

            let output = "";
            let errorOutput = "";
            pyProcess.stdout.on("data", (data) => { output += data.toString(); });
            pyProcess.stderr.on("data", (data) => { errorOutput += data.toString(); });
            
            pyProcess.on("close", (code) => {
                if (code === 0) {
                    try {
                        resolve(JSON.parse(output));
                    } catch (e) { 
                        console.error("Failed to parse Python output:", output);
                        resolve(null); 
                    }
                } else { 
                    console.error(`Python process exited with code ${code}. Error: ${errorOutput}`);
                    resolve(null); 
                }
            });
        } catch (e) { 
            console.error("Error spawning Python process:", e);
            resolve(null); 
        }
    });
}

// Explicit unavailable response; never fabricate customer facts.
function getMockResponse(_prompt: string): string {
    return "AI analysis is unavailable. Use verified ML predictions and SHAP explanations.";
}

export async function getAIInsight(customerData: any, prediction: any) {
    if (!hasGemini() && !hasOpenAI()) {
        console.warn("No AI keys found, attempting Local RF Model...");
        const rfInsight = await runRandomForestPrediction(customerData);
        if (rfInsight) return rfInsight;
        return getMockResponse("insight");
    }

    const prompt = `
You are a customer retention expert analyzing why a customer might leave our service. 

**Customer Profile:**
- Contract Type: ${customerData.contract}
- Monthly Charges: $${customerData.monthlyCharges}
- Tenure: ${customerData.tenure} months
- Internet Service: ${customerData.internetService}
- Tech Support: ${customerData.techSupport}
- Payment Method: ${customerData.paymentMethod}
- Online Security: ${customerData.onlineSecurity}

**Risk Analysis:**
- Risk Level: ${prediction.riskLevel}
- Churn Probability: ${Math.round(prediction.probability * 100)}%
- Cost: $${prediction.churnCost}

**Your Task:**
Write a simple, non-technical explanation answering:
1. WHY this customer is likely to churn
2. WHAT we should do to keep them

Keep it short and conversational.
    `;

    // Try Gemini First
    if (hasGemini()) {
        try {
            console.log("Calling Gemini API for insight...");
            const genAI = getGemini();
            // Using flash-8b or flash for better rater limits if possible, stick to configured
            const model = genAI!.getGenerativeModel({ model: "gemini-flash-latest" });
            const result = await model.generateContent(prompt);
            return result.response.text();
        } catch (e: any) {
            console.error("Gemini Insight failed (falling back to OpenAI if available):", e.message);
        }
    }

    // Fallback to OpenAI
    if (hasOpenAI()) {
        try {
            console.log("Calling OpenAI API for insight...");
            const openai = getOpenAI();
            const response = await openai!.chat.completions.create({
                model: "gpt-4o-mini",
                messages: [{ role: "user", content: prompt }],
                max_tokens: 200
            });
            return response.choices[0].message.content || "";
        } catch (e: any) {
            console.error("OpenAI Insight failed:", e.message);
        }
    }

    console.warn("All AI services failed, returning unavailable status.");
    return getMockResponse("insight");
}

export async function getDetailedChurnExplanation(customerData: any, prediction: any, explanation: any[]) {
    if (!hasGemini() && !hasOpenAI()) {
        const rfInsight = await runRandomForestPrediction(customerData);
        if (rfInsight) return rfInsight;
        return getMockResponse("explaining to a business owner");
    }

    const topFactors = explanation.slice(0, 3).map(f =>
        `- ${f.feature}: ${f.value}`
    ).join('\n');

    const prompt = `
Explain to a business owner why this customer might leave.

**Customer:**
- Tenure: ${customerData.tenure} months
- Bill: $${customerData.monthlyCharges}
- Contract: ${customerData.contract}

**Risk Factors:**
${topFactors}

**Task:**
1. **The Situation** (1 sentence)
2. **Why They Might Leave** (2 bullets)
3. **What We Can Do** (2 bullets)

Keep it under 100 words.
    `;

    // Try Gemini First
    if (hasGemini()) {
        try {
            console.log("Calling Gemini API for detailed explanation...");
            const genAI = getGemini();
            const model = genAI!.getGenerativeModel({ model: process.env.GEMINI_MODEL || "gemini-flash-latest" });
            const result = await model.generateContent(prompt);
            return result.response.text();
        } catch (e: any) {
            console.error("Gemini Detailed Explanation failed (falling back to OpenAI if available):", e.message);
        }
    }

    // Fallback to OpenAI
    if (hasOpenAI()) {
        try {
            console.log("Calling OpenAI API for detailed explanation...");
            const openai = getOpenAI();
            const response = await openai!.chat.completions.create({
                model: process.env.OPENAI_MODEL || "gpt-4o-mini",
                messages: [{ role: "user", content: prompt }],
                max_tokens: 300
            });
            return response.choices[0].message.content || "";
        } catch (e: any) {
            console.error("OpenAI Detailed Explanation failed:", e.message);
        }
    }

    console.warn("All AI services failed during detailed explanation, returning unavailable status");
    return getMockResponse("explaining to a business owner");
}

export async function generateContent(prompt: string, systemPrompt?: string): Promise<string> {
    const fullPrompt = systemPrompt ? `${systemPrompt}\n\n${prompt}` : prompt;

    // Try Gemini First
    if (hasGemini()) {
        try {
            console.log("Calling Gemini API for content...");
            const genAI = getGemini();
            const model = genAI!.getGenerativeModel({ model: process.env.GEMINI_MODEL || "gemini-flash-latest" });
            const result = await model.generateContent(fullPrompt);
            return result.response.text();
        } catch (e: any) {
            console.error("Gemini Content generation failed (falling back to OpenAI if available):", e.message);
        }
    }

    // Fallback to OpenAI
    if (hasOpenAI()) {
        try {
            console.log("Calling OpenAI API for content...");
            const openai = getOpenAI();
            const response = await openai!.chat.completions.create({
                model: process.env.OPENAI_MODEL || "gpt-4o-mini",
                messages: [
                    ...(systemPrompt ? [{ role: "system" as const, content: systemPrompt }] : []),
                    { role: "user" as const, content: prompt }
                ],
                max_tokens: 500
            });
            return response.choices[0].message.content || "";
        } catch (e: any) {
            console.error("OpenAI Content generation failed:", e.message);
        }
    }

    // If we reach here, both failed or neither were available
    console.error("Content generation failed (All providers), returning unavailable status.");

    // Fallback Mock for chat
    return getMockResponse(prompt);
}

export async function chatWithAssistant(message: string, context: any) {
    // Fallback handled in generateContent


    const systemPrompt = `
        You are "ChurnGuard AI", a customer retention specialist.
        Help business owners identify why customers might leave and provide strategies.
    `;

    const contextPrompt = context ? `\nContext: ${JSON.stringify(context)}\n` : "";
    return generateContent(`${contextPrompt}User: ${message}`, systemPrompt);
}
