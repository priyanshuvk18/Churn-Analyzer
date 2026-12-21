import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { type InsertCustomer } from "@shared/schema";
import { apiUrl } from "@/lib/api";

// Define PredictResponse locally or import it if matched
export type PredictResponse = {
  prediction: boolean;
  probability: number;
  riskLevel: "Low" | "Medium" | "High";
  explanation: {
    feature: string;
    impact: number;
    value: any;
  }[];
  aiInsight?: string;
  strategy?: {
    name: string;
    action: string;
  };
  segment?: string;
  churnCost?: number;
  alertLevel?: string;
  customerId?: number;
  detailedExplanation?: string;
};

export function useAiAssistant() {
  return useMutation({
    mutationFn: async ({ message, context }: { message: string, context?: any }) => {
      const res = await fetch(apiUrl(api.assistant.path), {
        method: api.assistant.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, context }),
        credentials: "include",
      });
      if (!res.ok) throw new Error("AI Assistant failed");
      return api.assistant.responses[200].parse(await res.json());
    },
  });
}
import { useToast } from "@/hooks/use-toast";

export function useCustomers() {
  return useQuery({
    queryKey: [api.customers.list.path],
    queryFn: async () => {
      const res = await fetch(apiUrl(api.customers.list.path), { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch customers");
      return api.customers.list.responses[200].parse(await res.json());
    },
  });
}

export function useCustomer(id: number) {
  return useQuery({
    queryKey: [api.customers.get.path, id],
    queryFn: async () => {
      const url = buildUrl(api.customers.get.path, { id });
      const res = await fetch(apiUrl(url), { credentials: "include" });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error("Failed to fetch customer");
      return api.customers.get.responses[200].parse(await res.json());
    },
    enabled: !!id,
  });
}

export function useCreateCustomer() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: InsertCustomer) => {
      const res = await fetch(apiUrl(api.customers.create.path), {
        method: api.customers.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });

      if (!res.ok) {
        if (res.status === 400) {
          const error = await res.json();
          throw new Error(error.message || "Validation failed");
        }
        throw new Error("Failed to create customer");
      }
      return api.customers.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.customers.list.path] });
      queryClient.invalidateQueries({ queryKey: [api.dashboard.stats.path] });
      toast({
        title: "Success",
        description: "Customer created successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  });
}

export function usePredictChurn() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: InsertCustomer) => {
      // Ensure numeric fields are numbers, not strings from form inputs
      const payload = {
        ...data,
        tenure: Number(data.tenure),
        monthlyCharges: Number(data.monthlyCharges),
        totalCharges: Number(data.totalCharges),
        seniorCitizen: Number(data.seniorCitizen),
      };

      const res = await fetch(apiUrl(api.customers.predict.path), {
        method: api.customers.predict.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        credentials: "include",
      });

      if (!res.ok) throw new Error("Prediction failed");
      return api.customers.predict.responses[200].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.customers.list.path] });
      queryClient.invalidateQueries({ queryKey: [api.dashboard.stats.path] });
    },
    onError: (error) => {
      toast({
        title: "Prediction Failed",
        description: error.message,
        variant: "destructive",
      });
    }
  });
}

export function useUploadCsv() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch(apiUrl(api.upload.csv.path), {
        method: api.upload.csv.method,
        body: formData,
        credentials: "include",
      });

      if (!res.ok) throw new Error("Upload failed");
      return api.upload.csv.responses[200].parse(await res.json());
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [api.customers.list.path] });
      queryClient.invalidateQueries({ queryKey: [api.dashboard.stats.path] });
      toast({
        title: "Upload Complete",
        description: data.message,
      });
    },
    onError: (error) => {
      toast({
        title: "Upload Failed",
        description: error.message,
        variant: "destructive",
      });
    }
  });
}

export function useApplyTactic() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ customerId, tacticId, churnProbability, notes }: { customerId: number, tacticId: number, churnProbability: number, notes?: string }) => {
      const res = await fetch(apiUrl("/api/retention/apply"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ customerId, tacticId, churnProbability, notes }),
        credentials: "include",
      });

      if (!res.ok) throw new Error("Failed to apply tactic");
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.dashboard.stats.path] });
      toast({
        title: "Tactic Applied",
        description: "Retention tactic has been successfully recorded.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  });
}
