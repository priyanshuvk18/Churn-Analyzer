import { Layout } from "@/components/Layout";
import { ModelMonitoringDashboard } from "@/components/ModelMonitoringDashboard";

export default function ModelMonitoring() {
    return (
        <Layout>
            <div className="space-y-6">
                <div>
                    <h1 className="text-4xl font-extrabold tracking-tight text-foreground">
                        Model Monitoring & Drift Detection
                    </h1>
                    <p className="text-lg text-muted-foreground mt-2">
                        Track model performance, detect data drift, and manage ML operations
                    </p>
                </div>

                <ModelMonitoringDashboard />
            </div>
        </Layout>
    );
}
