import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@shared/routes";
import { useToast } from "@/hooks/use-toast";
import { apiUrl } from "@/lib/api";

export function useModels() {
  return useQuery({
    queryKey: [api.models.list.path],
    queryFn: async () => {
      const res = await fetch(apiUrl(api.models.list.path), { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch models");
      return api.models.list.responses[200].parse(await res.json());
    },
  });
}

export function useActiveModel() {
  return useQuery({
    queryKey: [api.models.active.path],
    queryFn: async () => {
      const res = await fetch(apiUrl(api.models.active.path), { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch active model");
      return api.models.active.responses[200].parse(await res.json());
    },
  });
}

export function useTrainModel() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (algorithm: 'LogisticRegression' | 'RandomForest' | 'XGBoost' | 'Trend Model' | 'Gemma-3-4b') => {
      const res = await fetch(apiUrl(api.models.train.path), {
        method: api.models.train.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ algorithm }),
        credentials: "include",
      });

      if (!res.ok) throw new Error("Model training failed");
      return api.models.train.responses[200].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.models.list.path] });
      queryClient.invalidateQueries({ queryKey: [api.models.active.path] });
      toast({
        title: "Training Complete",
        description: "New model has been trained and activated.",
      });
    },
    onError: (error) => {
      toast({
        title: "Training Failed",
        description: error.message,
        variant: "destructive",
      });
    }
  });
}
