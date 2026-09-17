import { Layout } from "@/components/Layout";
import { useCustomers, useUploadCsv } from "@/hooks/use-customers";
import { useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { UploadCloud, FileSpreadsheet, Loader2 } from "lucide-react";
import { RiskBadge } from "@/components/RiskBadge";
import { CustomerExplanationDialog } from "@/components/CustomerExplanationDialog";
import { cn } from "@/lib/utils";

export default function Data() {
  const { data: customers, isLoading } = useCustomers();
  const { mutate: uploadCsv, isPending: isUploading } = useUploadCsv();

  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      uploadCsv(acceptedFiles[0]);
    }
  }, [uploadCsv]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'text/csv': ['.csv'],
      'application/vnd.ms-excel': ['.csv']
    },
    maxFiles: 1
  });

  return (
    <Layout>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-foreground">Data Management</h1>
        <p className="text-muted-foreground mt-1">Upload and manage customer datasets</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
        {/* Upload Area */}
        <Card className="lg:col-span-1 shadow-md border-primary/10">
          <CardHeader>
            <CardTitle>Import Dataset</CardTitle>
            <CardDescription>Upload CSV files for batch processing</CardDescription>
          </CardHeader>
          <CardContent>
            <div
              {...getRootProps()}
              className={cn(
                "border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors duration-200 flex flex-col items-center justify-center min-h-[200px]",
                isDragActive ? "border-primary bg-primary/5" : "border-border hover:border-primary/50 hover:bg-secondary/50",
                isUploading && "pointer-events-none opacity-50"
              )}
            >
              <input {...getInputProps()} />
              {isUploading ? (
                <Loader2 className="w-10 h-10 text-primary animate-spin mb-4" />
              ) : (
                <UploadCloud className="w-10 h-10 text-muted-foreground mb-4" />
              )}
              <p className="text-sm font-medium">
                {isUploading ? "Processing..." : isDragActive ? "Drop file here" : "Drag & drop CSV here"}
              </p>
              <p className="text-xs text-muted-foreground mt-2">
                or click to browse
              </p>
            </div>
            <div className="mt-4 flex items-center gap-2 text-xs text-muted-foreground bg-secondary/50 p-3 rounded-lg">
              <FileSpreadsheet className="w-4 h-4" />
              <span>Supported format: .csv (max 10MB)</span>
            </div>
          </CardContent>
        </Card>

        {/* Recent Data Overview - Placeholder for more stats */}
        <Card className="lg:col-span-2 shadow-sm bg-gradient-to-br from-card to-secondary/10">
          <CardHeader>
            <CardTitle>Data Overview</CardTitle>
            <CardDescription>Current dataset metrics</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-4 text-center">
              <div className="p-4 bg-background rounded-xl border border-border/50">
                <p className="text-3xl font-bold text-primary">{customers?.length || 0}</p>
                <p className="text-xs text-muted-foreground mt-1">Total Records</p>
              </div>
              <div className="p-4 bg-background rounded-xl border border-border/50">
                <p className="text-3xl font-bold text-orange-500">
                  {customers?.filter(c => c.riskLevel === "High").length || 0}
                </p>
                <p className="text-xs text-muted-foreground mt-1">High Risk</p>
              </div>
              <div className="p-4 bg-background rounded-xl border border-border/50">
                <p className="text-3xl font-bold text-blue-500">
                  {customers?.filter(c => c.contract === "Month-to-month").length || 0}
                </p>
                <p className="text-xs text-muted-foreground mt-1">Monthly Contracts</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="shadow-md">
        <CardHeader>
          <CardTitle>Customer Registry</CardTitle>
          <CardDescription>Full list of analyzed customers</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Customer ID</TableHead>
                  <TableHead>Contract</TableHead>
                  <TableHead>Monthly Charges</TableHead>
                  <TableHead>Tenure</TableHead>
                  <TableHead>Prediction</TableHead>
                  <TableHead>Risk Level</TableHead>
                  <TableHead className="text-right">Probability</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  [1, 2, 3, 4, 5].map((i) => (
                    <TableRow key={i}>
                      <TableCell colSpan={8} className="text-center py-4 text-muted-foreground">Loading...</TableCell>
                    </TableRow>
                  ))
                ) : customers && customers.length > 0 ? (
                  customers.slice(0, 10).map((customer) => (
                    <TableRow key={customer.id} className="hover:bg-secondary/30">
                      <TableCell className="font-medium">#{customer.id}</TableCell>
                      <TableCell>{customer.contract}</TableCell>
                      <TableCell>₹{customer.monthlyCharges}</TableCell>
                      <TableCell>{customer.tenure} months</TableCell>
                      <TableCell>
                        <span className={cn(
                          "inline-block w-2 h-2 rounded-full mr-2",
                          customer.prediction ? "bg-red-500" : "bg-green-500"
                        )} />
                        {customer.prediction ? "Churn" : "Retain"}
                      </TableCell>
                      <TableCell>
                        <RiskBadge level={customer.riskLevel || "Low"} />
                      </TableCell>
                      <TableCell className="text-right font-mono">
                        {(customer.predictionProbability ? customer.predictionProbability * 100 : 0).toFixed(1)}%
                      </TableCell>
                      <TableCell className="text-right">
                        <CustomerExplanationDialog customer={customer} />
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={8} className="h-24 text-center">
                      No data found. Upload a CSV to get started.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </Layout>
  );
}
