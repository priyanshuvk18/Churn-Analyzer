import "./env";
import { connectDB } from "./db";
import { storage } from "./storage";

async function seed() {
  console.log("Seeding customers...");
  
  await connectDB();

  const seedData = [
    { userId: 1, gender: "Female", seniorCitizen: 0, partner: "Yes", dependents: "No", tenure: 1, phoneService: "No", multipleLines: "No phone service", internetService: "DSL", onlineSecurity: "No", onlineBackup: "Yes", deviceProtection: "No", techSupport: "No", streamingTV: "No", streamingMovies: "No", contract: "Month-to-month", paperlessBilling: "Yes", paymentMethod: "Electronic check", monthlyCharges: 29.85, totalCharges: 29.85, churn: false, prediction: false, predictionProbability: 0.2, riskLevel: "Low" },
    { userId: 1, gender: "Male", seniorCitizen: 0, partner: "No", dependents: "No", tenure: 34, phoneService: "Yes", multipleLines: "No", internetService: "DSL", onlineSecurity: "Yes", onlineBackup: "No", deviceProtection: "Yes", techSupport: "No", streamingTV: "No", streamingMovies: "No", contract: "One year", paperlessBilling: "No", paymentMethod: "Mailed check", monthlyCharges: 56.95, totalCharges: 1889.5, churn: false, prediction: false, predictionProbability: 0.1, riskLevel: "Low" },
    { userId: 1, gender: "Male", seniorCitizen: 0, partner: "No", dependents: "No", tenure: 2, phoneService: "Yes", multipleLines: "No", internetService: "DSL", onlineSecurity: "Yes", onlineBackup: "Yes", deviceProtection: "No", techSupport: "No", streamingTV: "No", streamingMovies: "No", contract: "Month-to-month", paperlessBilling: "Yes", paymentMethod: "Mailed check", monthlyCharges: 53.85, totalCharges: 108.15, churn: true, prediction: true, predictionProbability: 0.85, riskLevel: "High" },
    { userId: 1, gender: "Male", seniorCitizen: 0, partner: "No", dependents: "No", tenure: 45, phoneService: "No", multipleLines: "No phone service", internetService: "DSL", onlineSecurity: "Yes", onlineBackup: "No", deviceProtection: "Yes", techSupport: "Yes", streamingTV: "No", streamingMovies: "No", contract: "One year", paperlessBilling: "No", paymentMethod: "Bank transfer (automatic)", monthlyCharges: 42.3, totalCharges: 1840.75, churn: false, prediction: false, predictionProbability: 0.05, riskLevel: "Low" },
    { userId: 1, gender: "Female", seniorCitizen: 0, partner: "No", dependents: "No", tenure: 2, phoneService: "Yes", multipleLines: "No", internetService: "Fiber optic", onlineSecurity: "No", onlineBackup: "No", deviceProtection: "No", techSupport: "No", streamingTV: "No", streamingMovies: "No", contract: "Month-to-month", paperlessBilling: "Yes", paymentMethod: "Electronic check", monthlyCharges: 70.7, totalCharges: 151.65, churn: true, prediction: true, predictionProbability: 0.9, riskLevel: "High" },
    { userId: 1, gender: "Female", seniorCitizen: 0, partner: "No", dependents: "No", tenure: 8, phoneService: "Yes", multipleLines: "Yes", internetService: "Fiber optic", onlineSecurity: "No", onlineBackup: "No", deviceProtection: "Yes", techSupport: "No", streamingTV: "Yes", streamingMovies: "Yes", contract: "Month-to-month", paperlessBilling: "Yes", paymentMethod: "Electronic check", monthlyCharges: 99.65, totalCharges: 820.5, churn: true, prediction: true, predictionProbability: 0.75, riskLevel: "High" },
    { userId: 1, gender: "Male", seniorCitizen: 0, partner: "No", dependents: "Yes", tenure: 22, phoneService: "Yes", multipleLines: "Yes", internetService: "Fiber optic", onlineSecurity: "No", onlineBackup: "Yes", deviceProtection: "No", techSupport: "No", streamingTV: "Yes", streamingMovies: "No", contract: "Month-to-month", paperlessBilling: "Yes", paymentMethod: "Credit card (automatic)", monthlyCharges: 89.1, totalCharges: 1949.4, churn: false, prediction: true, predictionProbability: 0.6, riskLevel: "Medium" },
    { userId: 1, gender: "Female", seniorCitizen: 0, partner: "No", dependents: "No", tenure: 10, phoneService: "No", multipleLines: "No phone service", internetService: "DSL", onlineSecurity: "Yes", onlineBackup: "No", deviceProtection: "No", techSupport: "No", streamingTV: "No", streamingMovies: "No", contract: "Month-to-month", paperlessBilling: "No", paymentMethod: "Mailed check", monthlyCharges: 29.75, totalCharges: 301.9, churn: false, prediction: false, predictionProbability: 0.3, riskLevel: "Low" },
    { userId: 1, gender: "Female", seniorCitizen: 0, partner: "Yes", dependents: "No", tenure: 28, phoneService: "Yes", multipleLines: "Yes", internetService: "Fiber optic", onlineSecurity: "No", onlineBackup: "No", deviceProtection: "Yes", techSupport: "Yes", streamingTV: "Yes", streamingMovies: "Yes", contract: "Month-to-month", paperlessBilling: "Yes", paymentMethod: "Electronic check", monthlyCharges: 104.8, totalCharges: 3046.05, churn: true, prediction: true, predictionProbability: 0.65, riskLevel: "Medium" },
    { userId: 1, gender: "Male", seniorCitizen: 0, partner: "No", dependents: "Yes", tenure: 62, phoneService: "Yes", multipleLines: "No", internetService: "DSL", onlineSecurity: "Yes", onlineBackup: "Yes", deviceProtection: "No", techSupport: "No", streamingTV: "No", streamingMovies: "No", contract: "One year", paperlessBilling: "No", paymentMethod: "Bank transfer (automatic)", monthlyCharges: 56.15, totalCharges: 3487.95, churn: false, prediction: false, predictionProbability: 0.05, riskLevel: "Low" }
  ];

  for (const data of seedData) {
    await storage.createCustomer(data as any, 1);
  }

  console.log("Seed complete!");
  process.exit(0);
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
