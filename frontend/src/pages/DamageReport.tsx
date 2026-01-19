import { useState, useEffect } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Search, Download, Loader2, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";

interface DamageRecord {
  id: number;
  job_number: string;
  job_date: string;
  product_name: string;
  good_qty: number;
  damage_qty: number;
  machine_name: string;
  mold_name: string;
  operator_name: string | null;
  damage_percentage: number;
  notes: string | null;
}

interface DamageSummary {
  total_damage: number;
  total_good: number;
  overall_damage_percentage: number;
}

const API_URL = "http://localhost:5000/api";

export default function DamageReport() {
  const [damages, setDamages] = useState<DamageRecord[]>([]);
  const [summary, setSummary] = useState<DamageSummary | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState(new Date().toISOString().split("T")[0]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    // Set start date to 30 days ago
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    setStartDate(thirtyDaysAgo.toISOString().split("T")[0]);
  }, []);

  useEffect(() => {
    if (startDate) {
      fetchDamageReport();
    }
  }, [startDate, endDate]);

  const fetchDamageReport = async () => {
    setIsLoading(true);
    try {
      const token = localStorage.getItem("token");
      const params = new URLSearchParams();
      if (startDate) params.append("start_date", startDate);
      if (endDate) params.append("end_date", endDate);
      if (searchQuery) params.append("product_name", searchQuery);

      const response = await fetch(
        `${API_URL}/production/damage-report?${params.toString()}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      const data = await response.json();
      if (data.success) {
        setDamages(data.data);
        setSummary(data.summary);
      }
    } catch (error) {
      console.error("Fetch damage report error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearch = () => {
    fetchDamageReport();
  };

  const handleExport = () => {
    const headers = [
      "Job Number",
      "Date",
      "Product Name",
      "Machine",
      "Mold",
      "Operator",
      "Good Qty",
      "Damage Qty",
      "Damage %",
      "Notes",
    ];
    const csvContent = [
      headers.join(","),
      ...damages.map((item) => [
        item.job_number,
        item.job_date,
        `"${item.product_name}"`,
        `"${item.machine_name}"`,
        `"${item.mold_name}"`,
        item.operator_name ? `"${item.operator_name}"` : '""',
        item.good_qty,
        item.damage_qty,
        item.damage_percentage,
        item.notes ? `"${item.notes}"` : '""',
      ].join(","))
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `damage-report-${startDate}-to-${endDate}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  };

  const filteredDamages = damages.filter(
    (item) =>
      item.product_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.job_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.machine_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.mold_name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <AppLayout
      title="Damage Report"
      subtitle="Analyze production damage and quality issues"
    >
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
        <div className="stat-card">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-xl bg-destructive/10">
              <AlertTriangle className="h-6 w-6 text-destructive" />
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">
                Total Damage
              </p>
              <p className="stat-card-value text-destructive">
                {summary?.total_damage.toLocaleString() || 0}
              </p>
            </div>
          </div>
        </div>
        <div className="stat-card">
          <p className="text-sm font-medium text-muted-foreground">
            Total Good Production
          </p>
          <p className="stat-card-value mt-1 text-success">
            {summary?.total_good.toLocaleString() || 0}
          </p>
        </div>
        <div className="stat-card">
          <p className="text-sm font-medium text-muted-foreground">
            Damage Percentage
          </p>
          <p
            className={cn(
              "stat-card-value mt-1",
              (summary?.overall_damage_percentage || 0) > 5
                ? "text-destructive"
                : (summary?.overall_damage_percentage || 0) > 2
                ? "text-warning"
                : "text-success"
            )}
          >
            {summary?.overall_damage_percentage.toFixed(2) || "0.00"}%
          </p>
        </div>
        <div className="stat-card">
          <p className="text-sm font-medium text-muted-foreground">
            Total Records
          </p>
          <p className="stat-card-value mt-1">{filteredDamages.length}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="space-y-2">
          <Label>Start Date</Label>
          <Input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label>End Date</Label>
          <Input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label>Search</Label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>
        <div className="space-y-2">
          <Label className="invisible">Actions</Label>
          <div className="flex gap-2">
            <Button onClick={handleSearch} className="flex-1">
              Apply Filters
            </Button>
            <Button variant="outline" onClick={handleExport}>
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button>
          </div>
        </div>
      </div>

      {/* Loading State */}
      {isLoading && (
        <div className="flex justify-center items-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      )}

      {/* Damage Table */}
      {!isLoading && (
        <div className="bg-card rounded-lg border border-border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Job Number</th>
                  <th>Date</th>
                  <th>Product Name</th>
                  <th>Machine</th>
                  <th>Mold</th>
                  <th>Operator</th>
                  <th>Good Qty</th>
                  <th>Damage Qty</th>
                  <th>Damage %</th>
                  <th>Notes</th>
                </tr>
              </thead>
              <tbody>
                {filteredDamages.length === 0 ? (
                  <tr>
                    <td
                      colSpan={10}
                      className="text-center py-8 text-muted-foreground"
                    >
                      {damages.length === 0
                        ? "No damage records found for the selected period."
                        : "No records match your search criteria."}
                    </td>
                  </tr>
                ) : (
                  filteredDamages.map((item) => (
                    <tr key={item.id}>
                      <td className="font-mono font-medium text-primary">
                        {item.job_number}
                      </td>
                      <td className="text-muted-foreground">
                        {new Date(item.job_date).toLocaleDateString('en-GB')}
                      </td>
                      <td className="font-medium">{item.product_name}</td>
                      <td className="text-muted-foreground">
                        {item.machine_name}
                      </td>
                      <td className="text-muted-foreground">{item.mold_name}</td>
                      <td className="text-muted-foreground">
                        {item.operator_name || "N/A"}
                      </td>
                      <td className="font-semibold text-success">
                        {item.good_qty.toLocaleString()}
                      </td>
                      <td className="font-semibold text-destructive">
                        {item.damage_qty.toLocaleString()}
                      </td>
                      <td>
                        <span
                          className={cn(
                            "font-bold",
                            item.damage_percentage > 5
                              ? "text-destructive"
                              : item.damage_percentage > 2
                              ? "text-warning"
                              : "text-success"
                          )}
                        >
                          {item.damage_percentage.toFixed(2)}%
                        </span>
                      </td>
                      <td className="text-muted-foreground text-sm max-w-xs truncate">
                        {item.notes || "-"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Quality Insights */}
      {!isLoading && filteredDamages.length > 0 && (
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="stat-card">
            <h3 className="font-semibold text-foreground mb-4">Quality Benchmark</h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Excellent (0-1%)</span>
                <span className="text-success font-medium">Target</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Good (1-2%)</span>
                <span className="text-success font-medium">Acceptable</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Fair (2-5%)</span>
                <span className="text-warning font-medium">Needs Attention</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Poor (5%+)</span>
                <span className="text-destructive font-medium">Critical</span>
              </div>
            </div>
          </div>

          <div className="stat-card">
            <h3 className="font-semibold text-foreground mb-4">Current Status</h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Your Damage Rate</span>
                <span
                  className={cn(
                    "text-2xl font-bold",
                    (summary?.overall_damage_percentage || 0) > 5
                      ? "text-destructive"
                      : (summary?.overall_damage_percentage || 0) > 2
                      ? "text-warning"
                      : "text-success"
                  )}
                >
                  {summary?.overall_damage_percentage.toFixed(2)}%
                </span>
              </div>
              <p className="text-sm text-muted-foreground">
                {(summary?.overall_damage_percentage || 0) > 5
                  ? "⚠️ Critical: Immediate action required. Review machine settings, operator training, and material quality."
                  : (summary?.overall_damage_percentage || 0) > 2
                  ? "⚡ Fair: Monitor closely. Consider preventive measures."
                  : (summary?.overall_damage_percentage || 0) > 1
                  ? "✓ Good: Within acceptable range. Continue monitoring."
                  : "★ Excellent: Quality is optimal!"}
              </p>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}