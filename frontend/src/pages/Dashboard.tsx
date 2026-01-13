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
} from "lucide-react";

const lowStockItems = [
  { name: "PP Virgin", code: "PP-001", currentStock: 45, reorderLevel: 100, unit: "kg" },
  { name: "Blue Masterbatch", code: "COLOR-BLUE-002", currentStock: 8, reorderLevel: 20, unit: "kg" },
  { name: "Polythene Bags", code: "PACK-001", currentStock: 150, reorderLevel: 500, unit: "pcs" },
];

const recentJobs = [
  {
    id: "1",
    jobNumber: "JOB-2024-0145",
    date: "2024-01-13",
    machine: "Machine 1",
    mold: "Baby Plate",
    product: "Baby Plate Red",
    goodQty: 450,
    damageQty: 12,
    operator: "John Smith",
  },
  {
    id: "2",
    jobNumber: "JOB-2024-0144",
    date: "2024-01-13",
    machine: "Machine 2",
    mold: "Container Lid",
    product: "500ml Container Lid",
    goodQty: 820,
    damageQty: 8,
    operator: "Mike Johnson",
  },
  {
    id: "3",
    jobNumber: "JOB-2024-0143",
    date: "2024-01-13",
    machine: "Machine 1",
    mold: "Water Bottle Cap",
    product: "Blue Bottle Cap",
    goodQty: 1200,
    damageQty: 25,
    operator: "Sarah Williams",
  },
];

export default function Dashboard() {
  return (
    <AppLayout title="Dashboard" subtitle="Welcome back! Here's your factory overview.">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
        <StatCard
          title="Today's Production"
          value="2,470"
          subtitle="units produced"
          icon={Factory}
          trend={{ value: 12, isPositive: true }}
          variant="success"
        />
        <StatCard
          title="Raw Material Used"
          value="185 kg"
          subtitle="across all machines"
          icon={Package}
          variant="default"
        />
        <StatCard
          title="Pending Orders"
          value="8"
          subtitle="awaiting delivery"
          icon={Truck}
          variant="warning"
        />
        <StatCard
          title="Pending Invoices"
          value="Rs. 45,200"
          subtitle="3 invoices due"
          icon={FileText}
          variant="danger"
        />
      </div>

      {/* Machine Status & Low Stock */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-6">
          <MachineStatusCard
            name="Machine 1"
            code="MCH-001"
            status="running"
            currentJob="JOB-2024-0145"
            uptime="6h 23m"
          />
          <MachineStatusCard
            name="Machine 2"
            code="MCH-002"
            status="idle"
            uptime="2h 15m"
          />
        </div>
        <LowStockAlert items={lowStockItems} />
      </div>

      {/* Chart & Recent Jobs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ProductionChart />
        <RecentProductionTable jobs={recentJobs} />
      </div>
    </AppLayout>
  );
}
