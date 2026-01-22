import { useState, useEffect } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Loader2, Download, TrendingUp, Package, DollarSign } from "lucide-react";

const API_URL = "http://localhost:5000/api";

export default function Reports() {
  const [activeTab, setActiveTab] = useState("production");
  const [isLoading, setIsLoading] = useState(false);
  const [dateRange, setDateRange] = useState({
    start_date: new Date(new Date().setDate(1)).toISOString().split("T")[0],
    end_date: new Date().toISOString().split("T")[0],
  });

  const [productionData, setProductionData] = useState<any[]>([]);
  const [salesData, setSalesData] = useState<any[]>([]);
  const [inventoryData, setInventoryData] = useState<any>(null);
  const [financialData, setFinancialData] = useState<any>(null);

  useEffect(() => {
    if (activeTab === "production") fetchProductionReport();
    else if (activeTab === "sales") fetchSalesReport();
    else if (activeTab === "inventory") fetchInventoryReport();
    else if (activeTab === "financial") fetchFinancialSummary();
  }, [activeTab, dateRange]);

  const fetchProductionReport = async () => {
    setIsLoading(true);
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${API_URL}/reports/production?start_date=${dateRange.start_date}&end_date=${dateRange.end_date}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const data = await response.json();
      if (data.success) setProductionData(data.data);
    } catch (error) {
      console.error("Fetch production report error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchSalesReport = async () => {
    setIsLoading(true);
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${API_URL}/reports/sales?start_date=${dateRange.start_date}&end_date=${dateRange.end_date}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const data = await response.json();
      if (data.success) setSalesData(data.data);
    } catch (error) {
      console.error("Fetch sales report error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchInventoryReport = async () => {
    setIsLoading(true);
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_URL}/reports/inventory`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (data.success) setInventoryData(data.data);
    } catch (error) {
      console.error("Fetch inventory report error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchFinancialSummary = async () => {
    setIsLoading(true);
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_URL}/reports/financial`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (data.success) setFinancialData(data.data);
    } catch (error) {
      console.error("Fetch financial summary error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AppLayout title="Reports" subtitle="View business reports and analytics">
      {/* Date Range Filter */}
      {(activeTab === "production" || activeTab === "sales") && (
        <Card className="mb-6">
          <CardContent className="pt-6">
            <div className="flex items-end gap-4">
              <div className="flex-1 space-y-2">
                <Label>Start Date</Label>
                <Input
                  type="date"
                  value={dateRange.start_date}
                  onChange={(e) => setDateRange({ ...dateRange, start_date: e.target.value })}
                />
              </div>
              <div className="flex-1 space-y-2">
                <Label>End Date</Label>
                <Input
                  type="date"
                  value={dateRange.end_date}
                  onChange={(e) => setDateRange({ ...dateRange, end_date: e.target.value })}
                />
              </div>
              <Button variant="outline">
                <Download className="h-4 w-4 mr-2" />
                Export
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full max-w-2xl grid-cols-4">
          <TabsTrigger value="production">Production</TabsTrigger>
          <TabsTrigger value="sales">Sales</TabsTrigger>
          <TabsTrigger value="inventory">Inventory</TabsTrigger>
          <TabsTrigger value="financial">Financial</TabsTrigger>
        </TabsList>

        {/* Production Report */}
        <TabsContent value="production">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                Production Report
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-8 w-8 animate-spin text-primary" />
                </div>
              ) : (
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead className="text-right">Total Jobs</TableHead>
                        <TableHead className="text-right">Good Qty</TableHead>
                        <TableHead className="text-right">Damage Qty</TableHead>
                        <TableHead className="text-right">Total Produced</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {productionData.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                            No production data for selected period
                          </TableCell>
                        </TableRow>
                      ) : (
                        productionData.map((row, idx) => (
                          <TableRow key={idx}>
                            <TableCell className="font-medium">{row.date}</TableCell>
                            <TableCell className="text-right">{row.total_jobs}</TableCell>
                            <TableCell className="text-right text-success font-mono">
                              {parseInt(row.total_good).toLocaleString()}
                            </TableCell>
                            <TableCell className="text-right text-destructive font-mono">
                              {parseInt(row.total_damage).toLocaleString()}
                            </TableCell>
                            <TableCell className="text-right font-bold font-mono">
                              {parseInt(row.total_produced).toLocaleString()}
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Sales Report */}
        <TabsContent value="sales">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <DollarSign className="h-5 w-5" />
                Sales Report
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-8 w-8 animate-spin text-primary" />
                </div>
              ) : (
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead className="text-right">Total Sales</TableHead>
                        <TableHead className="text-right">Cash Sales</TableHead>
                        <TableHead className="text-right">Credit Sales</TableHead>
                        <TableHead className="text-right">Total Amount</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {salesData.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                            No sales data for selected period
                          </TableCell>
                        </TableRow>
                      ) : (
                        salesData.map((row, idx) => (
                          <TableRow key={idx}>
                            <TableCell className="font-medium">{row.date}</TableCell>
                            <TableCell className="text-right">{row.total_sales}</TableCell>
                            <TableCell className="text-right text-success font-mono">
                              Rs. {parseFloat(row.cash_sales).toLocaleString()}
                            </TableCell>
                            <TableCell className="text-right text-primary font-mono">
                              Rs. {parseFloat(row.credit_sales).toLocaleString()}
                            </TableCell>
                            <TableCell className="text-right font-bold font-mono">
                              Rs. {parseFloat(row.total_amount).toLocaleString()}
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Inventory Report */}
        <TabsContent value="inventory">
          <div className="grid gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Package className="h-5 w-5" />
                  Inventory Summary
                </CardTitle>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="flex justify-center py-8">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                  </div>
                ) : inventoryData ? (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="p-4 rounded-lg border">
                      <h3 className="font-medium mb-2">Raw Materials</h3>
                      <div className="space-y-1 text-sm">
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Total Items:</span>
                          <span className="font-mono">{inventoryData.rawMaterials.total_items || 0}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Total Stock:</span>
                          <span className="font-mono">{parseFloat(inventoryData.rawMaterials.total_stock || 0).toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-destructive">Low Stock:</span>
                          <span className="font-mono text-destructive">{inventoryData.rawMaterials.low_stock_items || 0}</span>
                        </div>
                      </div>
                    </div>
                    <div className="p-4 rounded-lg border">
                      <h3 className="font-medium mb-2">Packing Materials</h3>
                      <div className="space-y-1 text-sm">
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Total Items:</span>
                          <span className="font-mono">{inventoryData.packingMaterials.total_items || 0}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Total Stock:</span>
                          <span className="font-mono">{parseFloat(inventoryData.packingMaterials.total_stock || 0).toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-destructive">Low Stock:</span>
                          <span className="font-mono text-destructive">{inventoryData.packingMaterials.low_stock_items || 0}</span>
                        </div>
                      </div>
                    </div>
                    <div className="p-4 rounded-lg border">
                      <h3 className="font-medium mb-2">Finished Products</h3>
                      <div className="space-y-1 text-sm">
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Total Products:</span>
                          <span className="font-mono">{inventoryData.finishedProducts.total_products || 0}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Available Stock:</span>
                          <span className="font-mono">{parseInt(inventoryData.finishedProducts.total_stock || 0).toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-success">Total Produced:</span>
                          <span className="font-mono text-success">{parseInt(inventoryData.finishedProducts.total_produced || 0).toLocaleString()}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : null}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Financial Summary */}
        <TabsContent value="financial">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <DollarSign className="h-5 w-5" />
                Financial Summary
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-8 w-8 animate-spin text-primary" />
                </div>
              ) : financialData ? (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="p-4 rounded-lg border">
                      <h3 className="font-medium mb-2 text-success">Total Sales</h3>
                      <div className="text-2xl font-bold text-success">
                        Rs. {parseFloat(financialData.sales.total_sales || 0).toLocaleString()}
                      </div>
                      <div className="mt-2 space-y-1 text-sm">
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Cash:</span>
                          <span className="font-mono">Rs. {parseFloat(financialData.sales.cash_sales || 0).toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Credit:</span>
                          <span className="font-mono">Rs. {parseFloat(financialData.sales.credit_sales || 0).toLocaleString()}</span>
                        </div>
                      </div>
                    </div>
                    <div className="p-4 rounded-lg border">
                      <h3 className="font-medium mb-2 text-destructive">Maintenance Cost</h3>
                      <div className="text-2xl font-bold text-destructive">
                        Rs. {parseFloat(financialData.maintenanceCost || 0).toLocaleString()}
                      </div>
                    </div>
                    <div className="p-4 rounded-lg border">
                      <h3 className="font-medium mb-2 text-destructive">Packing Cost</h3>
                      <div className="text-2xl font-bold text-destructive">
                        Rs. {parseFloat(financialData.packingCost || 0).toLocaleString()}
                      </div>
                    </div>
                  </div>
                </div>
              ) : null}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </AppLayout>
  );
}
