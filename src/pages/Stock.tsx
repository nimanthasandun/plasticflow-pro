import { AppLayout } from "@/components/layout/AppLayout";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Search, Filter, Download, ArrowUpCircle, ArrowDownCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { useState } from "react";

interface StockItem {
  id: string;
  code: string;
  name: string;
  type: "virgin" | "raw" | "colour" | "additive" | "packing";
  unit: string;
  totalIn: number;
  totalUsed: number;
  currentBalance: number;
  reorderLevel: number;
}

const mockStock: StockItem[] = [
  {
    id: "1",
    code: "PP-001",
    name: "PP Virgin",
    type: "virgin",
    unit: "kg",
    totalIn: 500,
    totalUsed: 250,
    currentBalance: 250,
    reorderLevel: 100,
  },
  {
    id: "2",
    code: "HDPE-001",
    name: "HDPE Raw",
    type: "raw",
    unit: "kg",
    totalIn: 400,
    totalUsed: 220,
    currentBalance: 180,
    reorderLevel: 80,
  },
  {
    id: "3",
    code: "COLOR-BLUE-002",
    name: "Blue Masterbatch",
    type: "colour",
    unit: "kg",
    totalIn: 50,
    totalUsed: 35,
    currentBalance: 15,
    reorderLevel: 20,
  },
  {
    id: "4",
    code: "COLOR-RED-001",
    name: "Red Masterbatch",
    type: "colour",
    unit: "kg",
    totalIn: 60,
    totalUsed: 25,
    currentBalance: 35,
    reorderLevel: 20,
  },
  {
    id: "5",
    code: "PACK-001",
    name: "Polythene Bags 12x18",
    type: "packing",
    unit: "pcs",
    totalIn: 2000,
    totalUsed: 1550,
    currentBalance: 450,
    reorderLevel: 500,
  },
  {
    id: "6",
    code: "ADD-UV-001",
    name: "UV Stabilizer",
    type: "additive",
    unit: "kg",
    totalIn: 25,
    totalUsed: 10,
    currentBalance: 15,
    reorderLevel: 10,
  },
];

const typeLabels = {
  virgin: { label: "Virgin", className: "bg-primary/10 text-primary" },
  raw: { label: "Raw", className: "bg-accent/10 text-accent" },
  colour: { label: "Colour", className: "bg-info/10 text-info" },
  additive: { label: "Additive", className: "bg-warning/10 text-warning" },
  packing: { label: "Packing", className: "bg-muted text-muted-foreground" },
};

export default function Stock() {
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("all");

  const filteredStock = mockStock.filter((item) => {
    const matchesSearch =
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.code.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType = typeFilter === "all" || item.type === typeFilter;
    return matchesSearch && matchesType;
  });

  const totalValue = filteredStock.reduce(
    (sum, item) => sum + item.currentBalance,
    0
  );
  const lowStockCount = filteredStock.filter(
    (item) => item.currentBalance < item.reorderLevel
  ).length;

  return (
    <AppLayout
      title="Stock Overview"
      subtitle="Live stock balance of all raw materials"
    >
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <div className="stat-card">
          <p className="text-sm font-medium text-muted-foreground">Total Items</p>
          <p className="stat-card-value mt-1">{filteredStock.length}</p>
        </div>
        <div className="stat-card">
          <p className="text-sm font-medium text-muted-foreground">
            Low Stock Alerts
          </p>
          <p className="stat-card-value mt-1 text-destructive">{lowStockCount}</p>
        </div>
        <div className="stat-card">
          <p className="text-sm font-medium text-muted-foreground">
            Stock Movement Today
          </p>
          <div className="flex items-center gap-4 mt-1">
            <span className="flex items-center gap-1 text-success font-semibold">
              <ArrowUpCircle className="h-5 w-5" />
              +150 kg
            </span>
            <span className="flex items-center gap-1 text-destructive font-semibold">
              <ArrowDownCircle className="h-5 w-5" />
              -85 kg
            </span>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-4 mb-6">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by name or code..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="w-40">
            <Filter className="h-4 w-4 mr-2" />
            <SelectValue placeholder="Type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            <SelectItem value="virgin">Virgin</SelectItem>
            <SelectItem value="raw">Raw</SelectItem>
            <SelectItem value="colour">Colour</SelectItem>
            <SelectItem value="additive">Additive</SelectItem>
            <SelectItem value="packing">Packing</SelectItem>
          </SelectContent>
        </Select>
        <Button variant="outline">
          <Download className="h-4 w-4 mr-2" />
          Export
        </Button>
      </div>

      {/* Stock Table */}
      <div className="bg-card rounded-lg border border-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Material Name</th>
                <th>Type</th>
                <th>Total Stock In</th>
                <th>Total Used</th>
                <th>Current Balance</th>
                <th>Unit</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredStock.map((item) => {
                const isLowStock = item.currentBalance < item.reorderLevel;
                return (
                  <tr key={item.id}>
                    <td className="font-mono font-medium text-primary">
                      {item.code}
                    </td>
                    <td className="font-medium">{item.name}</td>
                    <td>
                      <span
                        className={cn(
                          "status-badge",
                          typeLabels[item.type].className
                        )}
                      >
                        {typeLabels[item.type].label}
                      </span>
                    </td>
                    <td className="text-success font-medium">
                      +{item.totalIn}
                    </td>
                    <td className="text-destructive font-medium">
                      -{item.totalUsed}
                    </td>
                    <td>
                      <span
                        className={cn(
                          "font-bold text-lg",
                          isLowStock ? "text-destructive" : "text-foreground"
                        )}
                      >
                        {item.currentBalance}
                      </span>
                    </td>
                    <td className="text-muted-foreground">{item.unit}</td>
                    <td>
                      {isLowStock ? (
                        <span className="status-badge status-badge-danger">
                          Low Stock
                        </span>
                      ) : (
                        <span className="status-badge status-badge-success">
                          OK
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </AppLayout>
  );
}
