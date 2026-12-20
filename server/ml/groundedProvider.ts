import { GoogleGenerativeAI } from "@google/generative-ai";
import OpenAI from "openai";

export type ProviderResult = {
    text: string;
    provider: "gemini" | "openai" | "offline";
};

const OFFLINE_GUIDANCE =
    "Review customer feedback, service quality, billing concerns " +
    "and suitable contract options. Validate any proposed offer " +
    "before applying it. Select a saved customer for verified risk analysis.";

export async function generateRetentionGuidance(
    topic: string
): Promise<ProviderResult> {
    const allowedTopics = [
        "customer retention",
        "service quality",
        "billing review",
        "contract options",
        "customer feedback"
    ];

    const safeTopic = allowedTopics.includes(topic)
        ? topic
        : "customer retention";

    const system =
        "You are a customer retention advisor. Provide general guidance only. " +
        "No customer records or historical outcomes are available. " +
        "Do not invent customer facts, statistics, success rates, " +
        "discount amounts or guaranteed outcomes. " +
        "Keep the response under 120 words.";

    const prompt = `Provide practical guidance about ${safeTopic}.`;

    const geminiKey = process.env.GEMINI_API_KEY?.trim();

    if (geminiKey) {
        try {
            const client = new GoogleGenerativeAI(geminiKey);

            const model = client.getGenerativeModel({
                model: process.env.GEMINI_MODEL || "gemini-2.5-flash-lite",
                systemInstruction: system,
                generationConfig: {
                    maxOutputTokens: 400,
                    temperature: 0.2
                }
            }, { timeout: 45000 });

            const result = await model.generateContent(prompt);
            const text = result.response.text().trim();

            if (text) {
                return { text, provider: "gemini" };
            }
        } catch {
            console.warn("Gemini unavailable; trying fallback.");
        }
    }

    const openaiKey = process.env.OPENAI_API_KEY?.trim();

    if (openaiKey && process.env.OPENAI_ENABLED !== "false") {
        try {
            const client = new OpenAI({
                apiKey: openaiKey,
                timeout: 15000,
                maxRetries: 0
            });

            const result = await client.chat.completions.create({
                model: process.env.OPENAI_MODEL || "gpt-4o-mini",
                messages: [
                    { role: "system", content: system },
                    { role: "user", content: prompt }
                ],
                max_completion_tokens: 400
            });

            const text = result.choices[0]?.message?.content?.trim();

            if (text) {
                return { text, provider: "openai" };
            }
        } catch {
            console.warn("OpenAI unavailable; using offline guidance.");
        }
    }

    return {
        text: ({
        "billing review":
            "Review billing concerns and compare suitable plans. Confirm affordability with the customer before proposing changes.",
        "contract options":
            "Review the current contract and discuss flexible renewal options without pressuring the customer.",
        "service quality":
            "Investigate reported service issues, resolve verified complaints and arrange follow-up support.",
        "customer feedback":
            "Collect customer feedback, identify recurring concerns and track whether corrective actions resolve them.",
        "customer retention": OFFLINE_GUIDANCE
    } as Record<string, string>)[safeTopic] || OFFLINE_GUIDANCE,
        provider: "offline"
    };
}
