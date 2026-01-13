import { AppLayout } from "@/components/layout/AppLayout";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, Download } from "lucide-react";
import { cn } from "@/lib/utils";
import { useState } from "react";

interface ProductOutput {
  id: string;
  productName: string;
  moldName: string;
  totalProduced: number;
  soldQty: number;
  availableStock: number;
}

const mockOutput: ProductOutput[] = [
  {
    id: "1",
    productName: "Baby Plate Red",
    moldName: "Baby Plate",
    totalProduced: 4500,
    soldQty: 4050,
    availableStock: 450,
  },
  {
    id: "2",
    productName: "Baby Plate Blue",
    moldName: "Baby Plate",
    totalProduced: 3200,
    soldQty: 2800,
    availableStock: 400,
  },
  {
    id: "3",
    productName: "500ml Container Lid",
    moldName: "Container Lid 500ml",
    totalProduced: 12500,
    soldQty: 11680,
    availableStock: 820,
  },
  {
    id: "4",
    productName: "Blue Bottle Cap",
    moldName: "Water Bottle Cap",
    totalProduced: 58000,
    soldQty: 56800,
    availableStock: 1200,
  },
  {
    id: "5",
    productName: "Red Bottle Cap",
    moldName: "Water Bottle Cap",
    totalProduced: 42000,
    soldQty: 41500,
    availableStock: 500,
  },
  {
    id: "6",
    productName: "Large Storage Box",
    moldName: "Storage Box Large",
    totalProduced: 850,
    soldQty: 765,
    availableStock: 85,
  },
];

export default function ProductionOutput() {
  const [searchQuery, setSearchQuery] = useState("");

  const filteredOutput = mockOutput.filter(
    (item) =>
      item.productName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.moldName.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const totalAvailable = filteredOutput.reduce(
    (sum, item) => sum + item.availableStock,
    0
  );

  return (
    <AppLayout
      title="Production Output"
      subtitle="View available finished product stock"
    >
      {/* Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <div className="stat-card">
          <p className="text-sm font-medium text-muted-foreground">
            Total Products
          </p>
          <p className="stat-card-value mt-1">{filteredOutput.length}</p>
        </div>
        <div className="stat-card">
          <p className="text-sm font-medium text-muted-foreground">
            Total Available Stock
          </p>
          <p className="stat-card-value mt-1 text-success">
            {totalAvailable.toLocaleString()}
          </p>
        </div>
        <div className="stat-card">
          <p className="text-sm font-medium text-muted-foreground">
            Total Produced (All Time)
          </p>
          <p className="stat-card-value mt-1">
            {filteredOutput
              .reduce((sum, item) => sum + item.totalProduced, 0)
              .toLocaleString()}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-4 mb-6">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search products or molds..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
        <Button variant="outline">
          <Download className="h-4 w-4 mr-2" />
          Export
        </Button>
      </div>

      {/* Output Table */}
      <div className="bg-card rounded-lg border border-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Product Name</th>
                <th>Mold</th>
                <th>Total Produced</th>
                <th>Sold Qty</th>
                <th>Available Stock</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredOutput.map((item) => {
                const stockPercentage =
                  (item.availableStock / item.totalProduced) * 100;
                return (
                  <tr key={item.id}>
                    <td className="font-medium">{item.productName}</td>
                    <td className="text-muted-foreground">{item.moldName}</td>
                    <td className="font-mono">
                      {item.totalProduced.toLocaleString()}
                    </td>
                    <td className="font-mono text-muted-foreground">
                      {item.soldQty.toLocaleString()}
                    </td>
                    <td>
                      <span
                        className={cn(
                          "font-bold text-lg",
                          item.availableStock < 100
                            ? "text-warning"
                            : "text-success"
                        )}
                      >
                        {item.availableStock.toLocaleString()}
                      </span>
                    </td>
                    <td>
                      {item.availableStock < 100 ? (
                        <span className="status-badge status-badge-warning">
                          Low Stock
                        </span>
                      ) : (
                        <span className="status-badge status-badge-success">
                          In Stock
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
