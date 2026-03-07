import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { api } from "@/lib/api";
import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Factory,
  Package,
  TrendingUp,
  TrendingDown,
  FileText,
  Wrench,
  Loader2,
  AlertTriangle,
  CheckCircle2,
  Clock,
  ArrowUpRight,
  Users,
  Box,
  BarChart3,
  DollarSign,
  CalendarClock,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface DashboardData {
  sales: {
    totalSales: number;
    totalAmount: number;
    cashSales: number;
    cashAmount: number;
    creditSales: number;
    creditAmount: number;
    pendingPayments: number;
    pendingAmount: number;
    paidInvoices: number;
    paidAmount: number;
  };
  inventory: {
    rawMaterials: { total_items: number; total_stock: number; low_stock_items: number };
    finishedProducts: { total_products: number; total_stock: number; total_produced: number };
  };
  maintenance: {
    totalRecords: number;
    totalCost: number;
    pendingMaintenance: number;
    upcomingMaintenance: number;
  };
  machines: Array<{ id: number; name: string; code: string; status: string }>;
  recentProduction: Array<{
    date: string;
    total_jobs: number;
    total_good: number;
    total_damage: number;
    total_produced: number;
  }>;
  accounts: {
    totalPayable: number;
    totalReceivable: number;
  };
}

const fmt = (n: number | string | undefined) =>
  `Rs. ${parseFloat(n?.toString() || "0").toLocaleString("en-LK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const fmtNum = (n: number | string | undefined) =>
  parseFloat(n?.toString() || "0").toLocaleString("en-LK");

export default function Dashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchAll();
  }, []);

  const fetchAll = async () => {
    setIsLoading(true);
    try {
      const [
        salesRes,
        inventoryRes,
        maintenanceRes,
        machinesRes,
        productionRes,
        suppliersRes,
        customersRes,
      ] = await Promise.all([
        api.get("/sales/stats"),
        api.get("/reports/inventory"),
        api.get("/maintenance/stats"),
        api.get("/machines"),
        api.get("/reports/production"),
        api.get("/accounts/suppliers"),
        api.get("/accounts/customers"),
      ]);

      const totalPayable = suppliersRes.success
        ? suppliersRes.data.reduce((s: number, a: any) => s + parseFloat(a.balance || 0), 0)
        : 0;
      const totalReceivable = customersRes.success
        ? customersRes.data.reduce((s: number, a: any) => s + parseFloat(a.balance || 0), 0)
        : 0;

      setData({
        sales: salesRes.success ? salesRes.data : {},
        inventory: inventoryRes.success ? inventoryRes.data : {},
        maintenance: maintenanceRes.success ? maintenanceRes.data : {},
        machines: machinesRes.success ? machinesRes.data : [],
        recentProduction: productionRes.success ? productionRes.data.slice(0, 7) : [],
        accounts: { totalPayable, totalReceivable },
      });
    } catch (e) {
      console.error("Dashboard fetch error:", e);
    } finally {
      setIsLoading(false);
    }
  };

  const STATUS_COLOR: Record<string, string> = {
    running: "bg-green-500",
    idle: "bg-slate-400",
    stopped: "bg-red-500",
    maintenance: "bg-amber-500",
  };

  if (isLoading) {
    return (
      <AppLayout title="Dashboard" subtitle="Factory overview">
        <div className="flex justify-center items-center py-32">
          <Loader2 className="h-12 w-12 animate-spin text-primary" />
        </div>
      </AppLayout>
    );
  }

  const s = data?.sales;
  const inv = data?.inventory;
  const mnt = data?.maintenance;
  const acc = data?.accounts;
  const machines = data?.machines ?? [];
  const prod = data?.recentProduction ?? [];

  // Today's totals from production report (first entry = most recent day)
  const todayProd = prod[0] ?? null;

  return (
    <AppLayout
      title="Dashboard"
      subtitle={`Factory overview — ${new Date().toLocaleDateString("en-GB", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}`}
    >
      {/* ── Top KPI Row ───────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 gap-4 mb-6">

        {/* Total Sales Revenue */}
        <Card className="border-green-200">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-2">
              <DollarSign className="h-4 w-4 text-green-600" />
              Total Sales Revenue
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-xl font-bold text-green-600">{fmt(s?.totalAmount)}</div>
            <p className="text-xs text-muted-foreground mt-1">{s?.totalSales ?? 0} invoices total</p>
          </CardContent>
        </Card>

        {/* Maintenance Cost */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-2">
              <Wrench className="h-4 w-4 text-primary" />
              Maintenance Cost
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-xl font-bold">{fmt(mnt?.totalCost)}</div>
            <p className="text-xs text-muted-foreground mt-1">{mnt?.totalRecords ?? 0} records total</p>
          </CardContent>
        </Card>
      </div>


      {/* ── Mid Row: Production + Inventory ──────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">

        {/* Today's Production */}
        <Card>
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Factory className="h-4 w-4 text-primary" /> Latest Production Day
            </CardTitle>
            <Link to="/production">
              <Button size="sm" variant="ghost" className="text-xs h-7 px-2">
                View <ArrowUpRight className="h-3 w-3 ml-1" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {todayProd ? (
              <div className="space-y-3">
                <div className="text-xs text-muted-foreground">
                  {new Date(todayProd.date).toLocaleDateString("en-GB")}
                </div>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div>
                    <div className="text-lg font-bold text-green-600">{fmtNum(todayProd.total_good)}</div>
                    <div className="text-xs text-muted-foreground">Good Units</div>
                  </div>
                  <div>
                    <div className="text-lg font-bold text-destructive">{fmtNum(todayProd.total_damage)}</div>
                    <div className="text-xs text-muted-foreground">Damaged</div>
                  </div>
                  <div>
                    <div className="text-lg font-bold">{todayProd.total_jobs}</div>
                    <div className="text-xs text-muted-foreground">Jobs</div>
                  </div>
                </div>
                {todayProd.total_produced > 0 && (
                  <div className="pt-1">
                    <div className="flex justify-between text-xs text-muted-foreground mb-1">
                      <span>Quality rate</span>
                      <span className="font-medium text-green-600">
                        {Math.round((todayProd.total_good / todayProd.total_produced) * 100)}%
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full bg-green-500 rounded-full"
                        style={{ width: `${Math.round((todayProd.total_good / todayProd.total_produced) * 100)}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground py-4 text-center">No production data yet</p>
            )}
          </CardContent>
        </Card>

        {/* Raw Materials */}
        <Card>
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Package className="h-4 w-4 text-orange-500" /> Raw Materials
            </CardTitle>
            <Link to="/materials">
              <Button size="sm" variant="ghost" className="text-xs h-7 px-2">
                View <ArrowUpRight className="h-3 w-3 ml-1" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between py-2 border-b">
              <span className="text-sm text-muted-foreground">Total Materials</span>
              <span className="font-semibold">{inv?.rawMaterials?.total_items ?? 0} items</span>
            </div>
            <div className="flex items-center justify-between py-2 border-b">
              <span className="text-sm text-muted-foreground">Current Stock</span>
              <span className="font-semibold">{fmtNum(inv?.rawMaterials?.total_stock)} units</span>
            </div>
            <div className="flex items-center justify-between py-2">
              <span className="text-sm text-muted-foreground flex items-center gap-1">
                <AlertTriangle className="h-3.5 w-3.5 text-amber-500" /> Low Stock
              </span>
              <Badge variant="outline" className={cn(
                "font-semibold",
                (inv?.rawMaterials?.low_stock_items ?? 0) > 0
                  ? "text-amber-600 border-amber-300 bg-amber-50"
                  : "text-green-600 border-green-300 bg-green-50"
              )}>
                {inv?.rawMaterials?.low_stock_items ?? 0} items
              </Badge>
            </div>
          </CardContent>
        </Card>

        {/* Finished Goods */}
        <Card>
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Box className="h-4 w-4 text-blue-500" /> Finished Goods
            </CardTitle>
            <Link to="/stock">
              <Button size="sm" variant="ghost" className="text-xs h-7 px-2">
                View <ArrowUpRight className="h-3 w-3 ml-1" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between py-2 border-b">
              <span className="text-sm text-muted-foreground">Products</span>
              <span className="font-semibold">{inv?.finishedProducts?.total_products ?? 0}</span>
            </div>
            <div className="flex items-center justify-between py-2 border-b">
              <span className="text-sm text-muted-foreground">Available Stock</span>
              <span className="font-semibold text-green-600">{fmtNum(inv?.finishedProducts?.total_stock)}</span>
            </div>
            <div className="flex items-center justify-between py-2">
              <span className="text-sm text-muted-foreground">Total Produced</span>
              <span className="font-semibold">{fmtNum(inv?.finishedProducts?.total_produced)}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ── Bottom Row: Machines + Sales Breakdown + Maintenance ─────── */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

        {/* Machine Status */}
        <Card>
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Factory className="h-4 w-4" /> Machines
            </CardTitle>
            <Link to="/machines">
              <Button size="sm" variant="ghost" className="text-xs h-7 px-2">
                View <ArrowUpRight className="h-3 w-3 ml-1" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {machines.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">No machines configured</p>
            ) : (
              <div className="space-y-2">
                {machines.slice(0, 6).map(m => (
                  <div key={m.id} className="flex items-center justify-between py-1.5 border-b last:border-0">
                    <div>
                      <p className="text-sm font-medium">{m.name}</p>
                      <p className="text-xs text-muted-foreground font-mono">{m.code}</p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className={cn("h-2 w-2 rounded-full", STATUS_COLOR[m.status] ?? "bg-slate-400")} />
                      <span className="text-xs capitalize text-muted-foreground">{m.status ?? "idle"}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Sales Breakdown */}
        <Card>
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-blue-500" /> Sales Breakdown
            </CardTitle>
            <Link to="/sales-records">
              <Button size="sm" variant="ghost" className="text-xs h-7 px-2">
                View <ArrowUpRight className="h-3 w-3 ml-1" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="space-y-3 pt-1">
            <div className="flex items-center justify-between py-2 border-b">
              <span className="text-sm text-muted-foreground">Cash Sales</span>
              <div className="text-right">
                <div className="text-sm font-semibold text-green-600">{fmt(s?.cashAmount)}</div>
                <div className="text-xs text-muted-foreground">{s?.cashSales ?? 0} invoices</div>
              </div>
            </div>
            <div className="flex items-center justify-between py-2 border-b">
              <span className="text-sm text-muted-foreground">Credit Sales</span>
              <div className="text-right">
                <div className="text-sm font-semibold text-blue-600">{fmt(s?.creditAmount)}</div>
                <div className="text-xs text-muted-foreground">{s?.creditSales ?? 0} invoices</div>
              </div>
            </div>
            <div className="flex items-center justify-between py-2 border-b">
              <span className="text-sm text-muted-foreground flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5 text-green-500" /> Collected
              </span>
              <div className="text-sm font-semibold text-green-600">{fmt(s?.paidAmount)}</div>
            </div>
            <div className="flex items-center justify-between py-2">
              <span className="text-sm text-muted-foreground flex items-center gap-1">
                <Clock className="h-3.5 w-3.5 text-amber-500" /> Pending
              </span>
              <div className="text-sm font-semibold text-amber-500">{fmt(s?.pendingAmount)}</div>
            </div>
          </CardContent>
        </Card>

        {/* Maintenance Alerts */}
        <Card>
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Wrench className="h-4 w-4 text-primary" /> Maintenance
            </CardTitle>
            <Link to="/maintenance">
              <Button size="sm" variant="ghost" className="text-xs h-7 px-2">
                View <ArrowUpRight className="h-3 w-3 ml-1" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="space-y-3 pt-1">
            <div className="flex items-center justify-between py-2 border-b">
              <span className="text-sm text-muted-foreground">Total Records</span>
              <span className="font-semibold">{mnt?.totalRecords ?? 0}</span>
            </div>
            <div className="flex items-center justify-between py-2 border-b">
              <span className="text-sm text-muted-foreground flex items-center gap-1">
                <Clock className="h-3.5 w-3.5 text-amber-500" /> Pending
              </span>
              <Badge variant="outline" className={cn(
                "font-semibold",
                (mnt?.pendingMaintenance ?? 0) > 0
                  ? "text-amber-600 border-amber-300 bg-amber-50"
                  : "text-green-600 border-green-300 bg-green-50"
              )}>
                {mnt?.pendingMaintenance ?? 0}
              </Badge>
            </div>
            <div className="flex items-center justify-between py-2 border-b">
              <span className="text-sm text-muted-foreground flex items-center gap-1">
                <CalendarClock className="h-3.5 w-3.5 text-blue-500" /> Upcoming
              </span>
              <Badge variant="outline" className="text-blue-600 border-blue-300 bg-blue-50 font-semibold">
                {mnt?.upcomingMaintenance ?? 0}
              </Badge>
            </div>
            <div className="flex items-center justify-between py-2">
              <span className="text-sm text-muted-foreground">Total Spent</span>
              <span className="font-semibold text-destructive">{fmt(mnt?.totalCost)}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ── Production History Table ───────────────────────────────────── */}
      {prod.length > 0 && (
        <Card className="mt-6">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-primary" /> Production History (Last {prod.length} Days)
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-muted/40 border-b">
                    <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Date</th>
                    <th className="text-center px-4 py-2.5 font-medium text-muted-foreground">Jobs</th>
                    <th className="text-right px-4 py-2.5 font-medium text-muted-foreground text-green-600">Good</th>
                    <th className="text-right px-4 py-2.5 font-medium text-muted-foreground text-destructive">Damaged</th>
                    <th className="text-right px-4 py-2.5 font-medium text-muted-foreground">Quality %</th>
                  </tr>
                </thead>
                <tbody>
                  {prod.map((p, i) => {
                    const rate = p.total_produced > 0
                      ? Math.round((p.total_good / p.total_produced) * 100)
                      : 100;
                    return (
                      <tr key={i} className="border-b last:border-0 hover:bg-muted/20">
                        <td className="px-4 py-2.5 text-muted-foreground">
                          {new Date(p.date).toLocaleDateString("en-GB")}
                        </td>
                        <td className="px-4 py-2.5 text-center font-medium">{p.total_jobs}</td>
                        <td className="px-4 py-2.5 text-right font-mono text-green-600">{fmtNum(p.total_good)}</td>
                        <td className="px-4 py-2.5 text-right font-mono text-destructive">{fmtNum(p.total_damage)}</td>
                        <td className="px-4 py-2.5 text-right">
                          <span className={cn(
                            "font-semibold",
                            rate >= 95 ? "text-green-600" : rate >= 85 ? "text-amber-500" : "text-destructive"
                          )}>
                            {rate}%
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </AppLayout>
  );
}
