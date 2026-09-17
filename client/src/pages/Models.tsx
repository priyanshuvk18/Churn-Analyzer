import { Layout } from "@/components/Layout";
import { useModels, useActiveModel, useTrainModel } from "@/hooks/use-models";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BrainCircuit, Play, CheckCircle, BarChart3, Clock } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { format } from "date-fns";

export default function Models() {
  const { data: models, isLoading } = useModels();
  const { data: activeModel } = useActiveModel();
  const { mutate: train, isPending } = useTrainModel();

  return (
    <Layout>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-foreground">Machine Learning Models</h1>
        <p className="text-muted-foreground mt-1">Manage and train churn prediction algorithms</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Active Model */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="border-primary/20 bg-gradient-to-br from-card to-primary/5 shadow-lg">
            <CardHeader>
              <div className="flex justify-between items-start">
                <div>
                  <Badge className="mb-2 bg-green-500 hover:bg-green-600">Active Production Model</Badge>
                  <CardTitle className="text-2xl">{activeModel ? activeModel.name : "No Active Model"}</CardTitle>
                  <CardDescription>Currently handling all real-time predictions</CardDescription>
                </div>
                <BrainCircuit className="w-12 h-12 text-primary opacity-20" />
              </div>
            </CardHeader>
            <CardContent>
              {activeModel ? (
                <div className="grid grid-cols-3 gap-6 mt-4">
                  <div className="text-center p-4 bg-background/50 rounded-xl border border-border/50">
                    <p className="text-sm text-muted-foreground">Accuracy</p>
                    <p className="text-3xl font-bold text-primary">{((activeModel.accuracy || 0) * 100).toFixed(1)}%</p>
                  </div>
                  <div className="text-center p-4 bg-background/50 rounded-xl border border-border/50">
                    <p className="text-sm text-muted-foreground">Precision</p>
                    <p className="text-3xl font-bold text-blue-600">{((activeModel.precision || 0) * 100).toFixed(1)}%</p>
                  </div>
                  <div className="text-center p-4 bg-background/50 rounded-xl border border-border/50">
                    <p className="text-sm text-muted-foreground">F1 Score</p>
                    <p className="text-3xl font-bold text-indigo-600">{((activeModel.f1Score || 0) * 100).toFixed(1)}%</p>
                  </div>
                </div>
              ) : (
                <div className="h-32 flex items-center justify-center text-muted-foreground border-2 border-dashed border-border rounded-xl">
                  No active model selected
                </div>
              )}
            </CardContent>
          </Card>

          <h3 className="text-xl font-bold mt-8 mb-4">Model History</h3>
          <div className="space-y-4">
            {isLoading ? (
              <p>Loading models...</p>
            ) : models?.map((model) => (
              <Card key={model.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-4 flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center">
                      <BarChart3 className="w-5 h-5 text-muted-foreground" />
                    </div>
                    <div>
                      <h4 className="font-semibold">{model.name}</h4>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Clock className="w-3 h-3" />
                        {model.createdAt ? format(new Date(model.createdAt), "MMM d, yyyy") : "N/A"}
                        <span>•</span>
                        <span>{model.type}</span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold">{((model.accuracy || 0) * 100).toFixed(1)}%</p>
                    <p className="text-xs text-muted-foreground">Accuracy</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Training Panel */}
        <div>
          <Card className="sticky top-8 border-border shadow-md">
            <CardHeader>
              <CardTitle>Train New Model</CardTitle>
              <CardDescription>Select an algorithm to retrain on latest data</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Button
                  variant="outline"
                  className="w-full justify-start h-auto py-4 px-4 hover:border-primary hover:bg-primary/5"
                  onClick={() => train("Gemma-3-4b")}
                  disabled={isPending}
                >
                  <div className="text-left">
                    <div className="font-semibold">Connect Local LLM</div>
                    <div className="text-xs text-muted-foreground font-normal">Provision google/gemma-3-4b via local endpoint</div>
                  </div>
                </Button>

              </div>

              {isPending && (
                <div className="space-y-2 pt-4">
                  <div className="flex justify-between text-xs font-medium">
                    <span>Training in progress...</span>
                    <span>75%</span>
                  </div>
                  <Progress value={75} className="h-2" />
                  <p className="text-xs text-muted-foreground text-center pt-2">
                    This may take a minute depending on dataset size
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout >
  );
}
