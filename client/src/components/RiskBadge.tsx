import { cn } from "@/lib/utils";

export function RiskBadge({ level }: { level: "Low" | "Medium" | "High" | string }) {
  const normalizedLevel = level.toLowerCase();
  
  return (
    <span
      className={cn(
        "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border",
        normalizedLevel === "low" && "bg-green-50 text-green-700 border-green-200",
        normalizedLevel === "medium" && "bg-yellow-50 text-yellow-700 border-yellow-200",
        normalizedLevel === "high" && "bg-red-50 text-red-700 border-red-200",
      )}
    >
      {level} Risk
    </span>
  );
}
