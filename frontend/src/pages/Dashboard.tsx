import { useState, useEffect } from "react";
import { api } from "@/lib/api";
import { AppLayout } from "@/components/layout/AppLayout";
import { StatCard } from "@/components/dashboard/StatCard";
import { MachineStatusCard } from "@/components/dashboard/MachineStatusCard";
import { LowStockAlert } from "@/components/dashboard/LowStockAlert";
import { RecentProductionTable } from "@/components/dashboard/RecentProductionTable";
import { ProductionChart } from "@/components/dashboard/ProductionChart";
import {
  Factory,
  Package,
  TrendingUp,
  AlertTriangle,
  FileText,
  Truck,
  Loader2,
} from "lucide-react";

export default function Dashboard() {
  const [stats, setStats] = useState<any>(null);
  const [machines, setMachines] = useState<any[]>([]);
  const [lowStock, setLowStock] = useState<any[]>([]);
  const [recentJobs, setRecentJobs] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    setIsLoading(true);
    try {
      // Fetch data in parallel
      const [machinesData, inventoryData, productionData] = await Promise.all([
        api.get("/machines"),
        api.get("/reports/inventory"),
        api.get("/production"),
      ]);

      if (machinesData.success) setMachines(machinesData.data);

      // Handle inventory/low stock
      // This is dynamic based on what we have in backend

      if (productionData.success) {
        setRecentJobs(productionData.data.slice(0, 5));
      }

    } catch (error) {
      console.error("Dashboard fetch error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AppLayout title="Dashboard" subtitle="Welcome back! Here's your factory overview.">
      {isLoading ? (
        <div className="flex justify-center items-center py-24">
          <Loader2 className="h-12 w-12 animate-spin text-primary" />
        </div>
      ) : (
        <>
          {/* Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
            <StatCard
              title="Today's Production"
              value="0"
              subtitle="units produced"
              icon={Factory}
              variant="success"
            />
            <StatCard
              title="Raw Material Used"
              value="0 kg"
              subtitle="across all machines"
              icon={Package}
              variant="default"
            />
            <StatCard
              title="Pending Orders"
              value="0"
              subtitle="awaiting delivery"
              icon={Truck}
              variant="warning"
            />
            <StatCard
              title="Pending Invoices"
              value="Rs. 0"
              subtitle="0 invoices due"
              icon={FileText}
              variant="danger"
            />
          </div>

          {/* Machine Status & Low Stock */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
            <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-6">
              {machines.length === 0 ? (
                <div className="col-span-full p-8 text-center border rounded-lg bg-card text-muted-foreground">
                  No machines configured.
                </div>
              ) : (
                machines.slice(0, 4).map((machine) => (
                  <MachineStatusCard
                    key={machine.id}
                    name={machine.name}
                    code={machine.code}
                    status={machine.status || "idle"}
                    uptime="-"
                  />
                ))
              )}
            </div>
            <LowStockAlert items={[]} />
          </div>

          {/* Chart & Recent Jobs */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <ProductionChart />
            <RecentProductionTable
              jobs={recentJobs.map(job => ({
                id: job.id.toString(),
                jobNumber: job.job_number,
                date: job.job_date,
                machine: job.machine_name,
                mold: job.mold_name,
                product: job.product_name,
                goodQty: job.good_qty,
                damageQty: job.damage_qty,
                operator: job.operator_name
              }))}
            />
          </div>
        </>
      )}
    </AppLayout>
  );
}
