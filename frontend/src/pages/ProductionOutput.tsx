import { useState, useEffect } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, Download, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface ProductOutput {
  id: number;
  name: string;
  product_code: string;
  mold_name: string;
  mold_code: string;
  total_produced: number;
  sold_qty: number;
  available_stock: number;
}

const API_URL = "http://localhost:5000/api";

export default function ProductionOutput() {
  const [products, setProducts] = useState<ProductOutput[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    setIsLoading(true);
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_URL}/production/finished-products`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (data.success) {
        setProducts(data.data);
      }
    } catch (error) {
      console.error("Fetch products error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const filteredOutput = products.filter(
    (item) =>
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.mold_name && item.mold_name.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (item.product_code && item.product_code.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const totalAvailable = filteredOutput.reduce(
    (sum, item) => sum + item.available_stock,
    0
  );

  const totalProduced = filteredOutput.reduce(
    (sum, item) => sum + item.total_produced,
    0
  );

  const handleExport = () => {
    // Create CSV content
    const headers = ["Product Code", "Product Name", "Mold", "Total Produced", "Sold Qty", "Available Stock", "Status"];
    const csvContent = [
      headers.join(","),
      ...filteredOutput.map(item => [
        item.product_code,
        `"${item.name}"`,
        item.mold_name ? `"${item.mold_name}"` : '""',
        item.total_produced,
        item.sold_qty,
        item.available_stock,
        item.available_stock < 100 ? "Low Stock" : "In Stock"
      ].join(","))
    ].join("\n");

    // Download CSV
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `production-output-${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  };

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
            {totalProduced.toLocaleString()}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-4 mb-6">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search products, codes, or molds..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
        <Button variant="outline" onClick={handleExport}>
          <Download className="h-4 w-4 mr-2" />
          Export to CSV
        </Button>
      </div>

      {/* Loading State */}
      {isLoading && (
        <div className="flex justify-center items-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      )}

      {/* Output Table */}
      {!isLoading && (
        <div className="bg-card rounded-lg border border-border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Product Code</th>
                  <th>Product Name</th>
                  <th>Mold</th>
                  <th>Total Produced</th>
                  <th>Sold Qty</th>
                  <th>Available Stock</th>
                  <th>Stock %</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredOutput.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="text-center py-8 text-muted-foreground">
                      No finished products found. Create production jobs to see output here.
                    </td>
                  </tr>
                ) : (
                  filteredOutput.map((item) => {
                    const stockPercentage =
                      item.total_produced > 0
                        ? ((item.available_stock / item.total_produced) * 100).toFixed(1)
                        : "0.0";
                    return (
                      <tr key={item.id}>
                        <td className="font-mono font-medium text-primary">
                          {item.product_code}
                        </td>
                        <td className="font-medium">{item.name}</td>
                        <td className="text-muted-foreground">
                          {item.mold_name || "N/A"}
                        </td>
                        <td className="font-mono">
                          {item.total_produced.toLocaleString()}
                        </td>
                        <td className="font-mono text-muted-foreground">
                          {item.sold_qty.toLocaleString()}
                        </td>
                        <td>
                          <span
                            className={cn(
                              "font-bold text-lg",
                              item.available_stock < 100
                                ? "text-warning"
                                : "text-success"
                            )}
                          >
                            {item.available_stock.toLocaleString()}
                          </span>
                        </td>
                        <td className="text-muted-foreground">
                          {stockPercentage}%
                        </td>
                        <td>
                          {item.available_stock < 100 ? (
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
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </AppLayout>
  );
}