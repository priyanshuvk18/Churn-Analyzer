import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";

interface StatsCardProps {
  title: string;
  value: string | number;
  description?: string;
  icon: LucideIcon;
  trend?: "up" | "down" | "neutral";
  trendValue?: string;
  className?: string;
}

export function StatsCard({ title, value, description, icon: Icon, trend, trendValue, className }: StatsCardProps) {
  return (
    <motion.div
      whileHover={{ y: -5, transition: { duration: 0.2 } }}
      className="h-full"
    >
      <Card className={cn("h-full overflow-hidden border-border/50 shadow-sm hover:shadow-xl hover:shadow-primary/5 transition-all duration-300", className)}>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-semibold tracking-wide uppercase text-muted-foreground">
            {title}
          </CardTitle>
          <div className="h-10 w-10 rounded-xl bg-primary/5 flex items-center justify-center border border-primary/10">
            <Icon className="h-5 w-5 text-primary" />
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex items-baseline gap-2">
            <div className="text-3xl font-extrabold font-display tracking-tight text-foreground">
              {value}
            </div>
            {trendValue && (
              <motion.span
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className={cn(
                  "text-xs font-bold px-2.5 py-1 rounded-lg",
                  trend === "up" ? "bg-green-100 text-green-700" :
                    trend === "down" ? "bg-red-100 text-red-700" :
                      "bg-gray-100 text-gray-700"
                )}>
                {trendValue}
              </motion.span>
            )}
          </div>
          {description && (
            <p className="text-sm text-muted-foreground mt-2 font-medium">
              {description}
            </p>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}
