import { Layout } from "@/components/Layout";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, ArrowRight, Calculator, ShieldAlert, CheckCircle2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useToast } from "@/hooks/use-toast";
import { usePredictChurn } from "@/hooks/use-customers";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const formSchema = z.object({
  gender: z.string().min(1, "Required"),
  seniorCitizen: z.string().min(1, "Required"),
  partner: z.string().min(1, "Required"),
  dependents: z.string().min(1, "Required"),
  tenure: z.coerce.number().min(0, "Must be >= 0"),
  phoneService: z.string().min(1, "Required"),
  multipleLines: z.string().min(1, "Required"),
  internetService: z.string().min(1, "Required"),
  onlineSecurity: z.string().min(1, "Required"),
  onlineBackup: z.string().min(1, "Required"),
  deviceProtection: z.string().min(1, "Required"),
  techSupport: z.string().min(1, "Required"),
  streamingTV: z.string().min(1, "Required"),
  streamingMovies: z.string().min(1, "Required"),
  contract: z.string().min(1, "Required"),
  paperlessBilling: z.string().min(1, "Required"),
  paymentMethod: z.string().min(1, "Required"),
  monthlyCharges: z.coerce.number().min(0),
  totalCharges: z.coerce.number().min(0),
  age: z.coerce.number().min(18).max(120),
  income: z.coerce.number().min(0),
  usage: z.coerce.number().min(0),
});

type FormValues = z.infer<typeof formSchema>;
type FormInputValues = z.input<typeof formSchema>;
type FormOutputValues = z.output<typeof formSchema>;

export default function Predict() {
  const { toast } = useToast();
  const { mutate: predictChurn, isPending, data: predictionData, reset: resetPrediction } = usePredictChurn();

  const form = useForm<FormInputValues, any, FormOutputValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      gender: "Male",
      seniorCitizen: "No",
      partner: "No",
      dependents: "No",
      tenure: 5,
      phoneService: "Yes",
      multipleLines: "No",
      internetService: "Fiber optic",
      onlineSecurity: "No",
      onlineBackup: "Yes",
      deviceProtection: "No",
      techSupport: "No",
      streamingTV: "No",
      streamingMovies: "No",
      contract: "Month-to-month",
      paperlessBilling: "Yes",
      paymentMethod: "Electronic check",
      monthlyCharges: 75.5,
      totalCharges: 377.5,
      age: 35,
      income: 50000,
      usage: 200,
    },
  });

  async function onSubmit(values: FormOutputValues) {
    predictChurn({
      gender: values.gender,
      seniorCitizen: values.seniorCitizen === "Yes" ? 1 : 0,
      partner: values.partner,
      dependents: values.dependents,
      tenure: values.tenure,
      phoneService: values.phoneService,
      multipleLines: values.multipleLines,
      internetService: values.internetService,
      onlineSecurity: values.onlineSecurity,
      onlineBackup: values.onlineBackup,
      deviceProtection: values.deviceProtection,
      techSupport: values.techSupport,
      streamingTV: values.streamingTV,
      streamingMovies: values.streamingMovies,
      contract: values.contract,
      paperlessBilling: values.paperlessBilling,
      paymentMethod: values.paymentMethod,
      monthlyCharges: values.monthlyCharges,
      totalCharges: values.totalCharges,
      age: values.age,
      income: values.income,
      usage: values.usage,
    } as any);
  }

  function handleReset() {
    form.reset();
    resetPrediction();
  }

  return (
    <Layout>
      <div className="max-w-6xl mx-auto pb-12">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground">Direct ML Prediction</h1>
          <p className="text-muted-foreground mt-1">Real-time model inference connected directly to FastAPI</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Input Form */}
          <div className="lg:col-span-8">
            <Card className="border-border/50 shadow-md">
              <CardHeader>
                <CardTitle>Customer Profile</CardTitle>
                <CardDescription>Enter metrics for risk assessment</CardDescription>
              </CardHeader>
              <CardContent>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                    {/* Demographics & Basic Info */}
                    <div>
                      <h3 className="text-sm font-semibold text-primary/80 mb-3 border-b pb-2">Demographics</h3>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <FormField control={form.control} name="gender" render={({ field }) => (
                          <FormItem>
                            <FormLabel>Gender</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                              <SelectContent>
                                <SelectItem value="Male">Male</SelectItem>
                                <SelectItem value="Female">Female</SelectItem>
                              </SelectContent>
                            </Select>
                          </FormItem>
                        )} />
                        <FormField control={form.control} name="age" render={({ field }) => (
                          <FormItem>
                            <FormLabel>Age</FormLabel>
                            <FormControl><Input type="number" value={(field.value as string | number | readonly string[] | undefined) ?? ""} onChange={field.onChange} onBlur={field.onBlur} name={field.name} ref={field.ref} /></FormControl>
                          </FormItem>
                        )} />
                        <FormField control={form.control} name="seniorCitizen" render={({ field }) => (
                          <FormItem>
                            <FormLabel>Senior Citizen</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                              <SelectContent>
                                <SelectItem value="Yes">Yes</SelectItem>
                                <SelectItem value="No">No</SelectItem>
                              </SelectContent>
                            </Select>
                          </FormItem>
                        )} />
                        <FormField control={form.control} name="partner" render={({ field }) => (
                          <FormItem>
                            <FormLabel>Partner</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                              <SelectContent>
                                <SelectItem value="Yes">Yes</SelectItem>
                                <SelectItem value="No">No</SelectItem>
                              </SelectContent>
                            </Select>
                          </FormItem>
                        )} />
                        <FormField control={form.control} name="dependents" render={({ field }) => (
                          <FormItem>
                            <FormLabel>Dependents</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                              <SelectContent>
                                <SelectItem value="Yes">Yes</SelectItem>
                                <SelectItem value="No">No</SelectItem>
                              </SelectContent>
                            </Select>
                          </FormItem>
                        )} />
                        <FormField control={form.control} name="income" render={({ field }) => (
                          <FormItem>
                            <FormLabel>Base Income (₹)</FormLabel>
                            <FormControl><Input type="number" step="1000" value={(field.value as string | number | readonly string[] | undefined) ?? ""} onChange={field.onChange} onBlur={field.onBlur} name={field.name} ref={field.ref} /></FormControl>
                          </FormItem>
                        )} />
                      </div>
                    </div>

                    {/* Services & Subscription */}
                    <div>
                      <h3 className="text-sm font-semibold text-primary/80 mb-3 border-b pb-2">Services & Subscription</h3>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <FormField control={form.control} name="tenure" render={({ field }) => (
                          <FormItem>
                            <FormLabel>Tenure (Months)</FormLabel>
                            <FormControl><Input type="number" value={(field.value as string | number | readonly string[] | undefined) ?? ""} onChange={field.onChange} onBlur={field.onBlur} name={field.name} ref={field.ref} /></FormControl>
                          </FormItem>
                        )} />
                        <FormField control={form.control} name="contract" render={({ field }) => (
                          <FormItem>
                            <FormLabel>Contract Type</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                              <SelectContent>
                                <SelectItem value="Month-to-month">Month-to-month</SelectItem>
                                <SelectItem value="One year">One year</SelectItem>
                                <SelectItem value="Two year">Two year</SelectItem>
                              </SelectContent>
                            </Select>
                          </FormItem>
                        )} />
                        <FormField control={form.control} name="phoneService" render={({ field }) => (
                          <FormItem>
                            <FormLabel>Phone Service</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                              <SelectContent>
                                <SelectItem value="Yes">Yes</SelectItem>
                                <SelectItem value="No">No</SelectItem>
                              </SelectContent>
                            </Select>
                          </FormItem>
                        )} />
                        <FormField control={form.control} name="multipleLines" render={({ field }) => (
                          <FormItem>
                            <FormLabel>Multiple Lines</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                              <SelectContent>
                                <SelectItem value="Yes">Yes</SelectItem>
                                <SelectItem value="No">No</SelectItem>
                                <SelectItem value="No phone service">No phone service</SelectItem>
                              </SelectContent>
                            </Select>
                          </FormItem>
                        )} />
                        <FormField control={form.control} name="internetService" render={({ field }) => (
                          <FormItem>
                            <FormLabel>Internet Service</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                              <SelectContent>
                                <SelectItem value="DSL">DSL</SelectItem>
                                <SelectItem value="Fiber optic">Fiber optic</SelectItem>
                                <SelectItem value="No">No</SelectItem>
                              </SelectContent>
                            </Select>
                          </FormItem>
                        )} />
                        <FormField control={form.control} name="onlineSecurity" render={({ field }) => (
                          <FormItem>
                            <FormLabel>Online Security</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                              <SelectContent>
                                <SelectItem value="Yes">Yes</SelectItem>
                                <SelectItem value="No">No</SelectItem>
                                <SelectItem value="No internet service">No internet service</SelectItem>
                              </SelectContent>
                            </Select>
                          </FormItem>
                        )} />
                        <FormField control={form.control} name="onlineBackup" render={({ field }) => (
                          <FormItem>
                            <FormLabel>Online Backup</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                              <SelectContent>
                                <SelectItem value="Yes">Yes</SelectItem>
                                <SelectItem value="No">No</SelectItem>
                                <SelectItem value="No internet service">No internet service</SelectItem>
                              </SelectContent>
                            </Select>
                          </FormItem>
                        )} />
                        <FormField control={form.control} name="deviceProtection" render={({ field }) => (
                          <FormItem>
                            <FormLabel>Device Protection</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                              <SelectContent>
                                <SelectItem value="Yes">Yes</SelectItem>
                                <SelectItem value="No">No</SelectItem>
                                <SelectItem value="No internet service">No internet service</SelectItem>
                              </SelectContent>
                            </Select>
                          </FormItem>
                        )} />
                        <FormField control={form.control} name="techSupport" render={({ field }) => (
                          <FormItem>
                            <FormLabel>Tech Support</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                              <SelectContent>
                                <SelectItem value="Yes">Yes</SelectItem>
                                <SelectItem value="No">No</SelectItem>
                                <SelectItem value="No internet service">No internet service</SelectItem>
                              </SelectContent>
                            </Select>
                          </FormItem>
                        )} />
                        <FormField control={form.control} name="streamingTV" render={({ field }) => (
                          <FormItem>
                            <FormLabel>Streaming TV</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                              <SelectContent>
                                <SelectItem value="Yes">Yes</SelectItem>
                                <SelectItem value="No">No</SelectItem>
                                <SelectItem value="No internet service">No internet service</SelectItem>
                              </SelectContent>
                            </Select>
                          </FormItem>
                        )} />
                        <FormField control={form.control} name="streamingMovies" render={({ field }) => (
                          <FormItem>
                            <FormLabel>Streaming Movies</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                              <SelectContent>
                                <SelectItem value="Yes">Yes</SelectItem>
                                <SelectItem value="No">No</SelectItem>
                                <SelectItem value="No internet service">No internet service</SelectItem>
                              </SelectContent>
                            </Select>
                          </FormItem>
                        )} />
                        <FormField control={form.control} name="usage" render={({ field }) => (
                          <FormItem>
                            <FormLabel>Usage Score</FormLabel>
                            <FormControl><Input type="number" value={(field.value as string | number | readonly string[] | undefined) ?? ""} onChange={field.onChange} onBlur={field.onBlur} name={field.name} ref={field.ref} /></FormControl>
                          </FormItem>
                        )} />
                      </div>
                    </div>

                    {/* Billing */}
                    <div>
                      <h3 className="text-sm font-semibold text-primary/80 mb-3 border-b pb-2">Billing</h3>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <FormField control={form.control} name="paperlessBilling" render={({ field }) => (
                          <FormItem>
                            <FormLabel>Paperless Billing</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                              <SelectContent>
                                <SelectItem value="Yes">Yes</SelectItem>
                                <SelectItem value="No">No</SelectItem>
                              </SelectContent>
                            </Select>
                          </FormItem>
                        )} />
                        <FormField control={form.control} name="paymentMethod" render={({ field }) => (
                          <FormItem>
                            <FormLabel>Payment Method</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                              <SelectContent>
                                <SelectItem value="Electronic check">Electronic check</SelectItem>
                                <SelectItem value="Mailed check">Mailed check</SelectItem>
                                <SelectItem value="Bank transfer (automatic)">Bank transfer</SelectItem>
                                <SelectItem value="Credit card (automatic)">Credit card</SelectItem>
                              </SelectContent>
                            </Select>
                          </FormItem>
                        )} />
                        <FormField control={form.control} name="monthlyCharges" render={({ field }) => (
                          <FormItem>
                            <FormLabel>Monthly Charges (₹)</FormLabel>
                            <FormControl><Input type="number" step="0.01" value={(field.value as string | number | readonly string[] | undefined) ?? ""} onChange={field.onChange} onBlur={field.onBlur} name={field.name} ref={field.ref} /></FormControl>
                          </FormItem>
                        )} />
                        <FormField control={form.control} name="totalCharges" render={({ field }) => (
                          <FormItem>
                            <FormLabel>Total Charges (₹)</FormLabel>
                            <FormControl><Input type="number" step="0.01" value={(field.value as string | number | readonly string[] | undefined) ?? ""} onChange={field.onChange} onBlur={field.onBlur} name={field.name} ref={field.ref} /></FormControl>
                          </FormItem>
                        )} />
                      </div>
                    </div>

                    <Button
                      type="submit"
                      className="w-full bg-primary hover:bg-primary/90 text-lg py-6 shadow-lg shadow-primary/25 rounded-xl mt-6"
                      disabled={isPending}
                    >
                      {isPending ? (
                        <>
                          <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                          Simulating Inference...
                        </>
                      ) : (
                        <>
                          Run Prediction API
                          <ArrowRight className="ml-2 h-5 w-5" />
                        </>
                      )}
                    </Button>
                  </form>
                </Form>
              </CardContent>
            </Card>
          </div>

          {/* Results Panel */}
          <div className="lg:col-span-4 sticky top-6">
            <AnimatePresence mode="wait">
              {predictionData ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="space-y-6"
                >
                  <Card className={`border-2 shadow-xl overflow-hidden ${predictionData.prediction === true ? 'border-red-200 bg-red-50/10' : 'border-green-200 bg-green-50/10'}`}>
                    <div className={`p-6 border-b ${predictionData.prediction === true ? "bg-red-50 border-red-100" : "bg-green-50 border-green-100"}`}>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-1">
                          {predictionData.prediction === true ? <ShieldAlert className="w-4 h-4 text-red-600" /> : <CheckCircle2 className="w-4 h-4 text-green-600" />}
                          AI Model Output
                        </span>
                        <div className={`px-3 py-1 rounded-full text-xs font-bold ${predictionData.prediction === true ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                          {predictionData.prediction === true ? 'HIGH RISK' : 'SECURE'}
                        </div>
                      </div>
                      <div className="mt-6 flex flex-col items-center justify-center py-4">
                        <span className="text-5xl lg:text-6xl font-black text-slate-900 tracking-tighter">
                          {(predictionData.probability * 100).toFixed(1)}%
                        </span>
                        <span className="text-sm font-medium text-slate-500 mt-2">Confidence Score</span>
                      </div>
                    </div>

                    <CardContent className="pt-6 space-y-4">
                      {predictionData.aiInsight && (
                        <div className="text-sm bg-white p-4 rounded-lg border border-slate-100 shadow-sm text-slate-700">
                          <strong>AI Insight:</strong> {predictionData.aiInsight}
                        </div>
                      )}
                      
                      {predictionData.strategy && (
                        <div className="text-sm bg-white p-4 rounded-lg border border-slate-100 shadow-sm text-slate-700 mt-2">
                          <strong>Suggested Action:</strong> {predictionData.strategy.action}
                        </div>
                      )}

                      <Button variant="outline" className="w-full rounded-xl border-dashed mt-4" onClick={handleReset}>
                        Clear & New Analysis
                      </Button>
                    </CardContent>
                  </Card>
                </motion.div>
              ) : (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="h-full flex flex-col items-center justify-center p-8 text-center border-2 border-dashed border-slate-200 rounded-2xl bg-slate-50/50 min-h-[400px]"
                >
                  <div className="w-20 h-20 rounded-3xl bg-white shadow-xl flex items-center justify-center mb-6 rotate-3">
                    <Calculator className="w-10 h-10 text-primary" />
                  </div>
                  <h3 className="font-bold text-xl text-slate-800 tracking-tight">AI Inference Engine</h3>
                  <p className="text-sm text-slate-500 mt-2 leading-relaxed">
                    Submit customer details to compute churn probability against the underlying model pipeline.
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </Layout>
  );
}
