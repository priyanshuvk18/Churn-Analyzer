import { storage } from "./storage";
import { scrypt, randomBytes } from "crypto";
import { promisify } from "util";

const scryptAsync = promisify(scrypt);

async function hashPassword(password: string) {
    const salt = randomBytes(16).toString("hex");
    const buf = (await scryptAsync(password, salt, 64)) as Buffer;
    return `${buf.toString("hex")}.${salt}`;
}

export async function seedMemoryStorage() {
    // Only auto-seed demo data in non-production environments
    if (process.env.NODE_ENV === "production" && process.env.AUTO_SEED !== "true") {
        console.log("Skipping demo data seed in production (set AUTO_SEED=true to override)");
        return;
    }

    console.log("Seeding memory storage...");

    const demoUsername = process.env.DEMO_USERNAME || "demo";
    const demoPassword = process.env.DEMO_PASSWORD || "password123";

    let user = await storage.getUserByUsername(demoUsername);
    if (!user) {
        const hashedPassword = await hashPassword(demoPassword);
        user = await storage.createUser({
            username: demoUsername,
            password: hashedPassword
        });
        console.log("Created demo user");
    }

    const userId = user._id || user.id;
    const customers = await storage.getCustomers(String(userId));
    if (customers.length > 0) return;

    const mockData = [
        { userId, gender: "Female", seniorCitizen: 0, partner: "Yes", dependents: "No", tenure: 1, phoneService: "No", multipleLines: "No phone service", internetService: "DSL", onlineSecurity: "No", onlineBackup: "Yes", deviceProtection: "No", techSupport: "No", streamingTV: "No", streamingMovies: "No", contract: "Month-to-month", paperlessBilling: "Yes", paymentMethod: "Electronic check", monthlyCharges: 29.85, totalCharges: 29.85, churn: false, prediction: false, predictionProbability: 0.2, riskLevel: "Low" },
        { userId, gender: "Male", seniorCitizen: 0, partner: "No", dependents: "No", tenure: 34, phoneService: "Yes", multipleLines: "No", internetService: "DSL", onlineSecurity: "Yes", onlineBackup: "No", deviceProtection: "Yes", techSupport: "No", streamingTV: "No", streamingMovies: "No", contract: "One year", paperlessBilling: "No", paymentMethod: "Mailed check", monthlyCharges: 56.95, totalCharges: 1889.5, churn: false, prediction: false, predictionProbability: 0.1, riskLevel: "Low" },
        { userId, gender: "Male", seniorCitizen: 0, partner: "No", dependents: "No", tenure: 2, phoneService: "Yes", multipleLines: "No", internetService: "DSL", onlineSecurity: "Yes", onlineBackup: "Yes", deviceProtection: "No", techSupport: "No", streamingTV: "No", streamingMovies: "No", contract: "Month-to-month", paperlessBilling: "Yes", paymentMethod: "Mailed check", monthlyCharges: 53.85, totalCharges: 108.15, churn: true, prediction: true, predictionProbability: 0.85, riskLevel: "High" },
    ];

    for (const data of mockData) {
        await storage.createCustomer(data as any, String(userId));
    }

    console.log("Memory storage seeded.");
}
