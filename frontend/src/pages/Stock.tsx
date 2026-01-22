import { useState, useEffect } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Search, Filter, Download, Loader2, Settings, PackageCheck, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

interface StockItem {
  id: number;
  code: string;
  name: string;
  type: "virgin" | "raw" | "colour" | "additive" | "packing";
  unit: string;
  current_stock: number;
  reorder_level: number;
  last_purchase_price: number | null;
}

interface FinishedProduct {
  id: number;
  product_code: string;
  name: string;
  available_stock: number;
}

interface ProductionOutput {
  id: number;
  date: string;
  packing_material_id: number;
  packing_material_name: string;
  packing_material_code: string;
  product_id: number;
  product_name: string;
  product_code: string;
  product_quantity: number;
  cost: number;
  notes: string;
  created_by_name: string;
  created_at: string;
}

const API_URL = "http://localhost:5000/api";

const typeLabels = {
  virgin: { label: "Virgin", className: "bg-primary/10 text-primary" },
  raw: { label: "Raw", className: "bg-accent/10 text-accent" },
  colour: { label: "Colour", className: "bg-info/10 text-info" },
  additive: { label: "Additive", className: "bg-warning/10 text-warning" },
  packing: { label: "Packing", className: "bg-muted text-muted-foreground" },
};

export default function Stock() {
  const [stockItems, setStockItems] = useState<StockItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [isLoading, setIsLoading] = useState(false);
  const [isReorderOpen, setIsReorderOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<StockItem | null>(null);
  const [newReorderLevel, setNewReorderLevel] = useState(0);
  const [isSaving, setIsSaving] = useState(false);

  // Production output state
  const [isProductionOutputOpen, setIsProductionOutputOpen] = useState(false);
  const [finishedProducts, setFinishedProducts] = useState<FinishedProduct[]>([]);
  const [productionOutputs, setProductionOutputs] = useState<ProductionOutput[]>([]);
  const [productionForm, setProductionForm] = useState({
    date: new Date().toISOString().split("T")[0],
    packing_material_id: "",
    product_id: "",
    product_quantity: 0,
    cost: 0,
    notes: "",
  });

  const { toast } = useToast();

  // Fetch stock items
  const fetchStock = async () => {
    setIsLoading(true);
    try {
      const token = localStorage.getItem("token");
      const url = `${API_URL}/materials${typeFilter !== 'all' ? `?type=${typeFilter}` : ''}`;
      const response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();
      if (data.success) {
        setStockItems(data.data);
      }
    } catch (error) {
      console.error("Fetch stock error:", error);
      toast({
        title: "Error",
        description: "Unable to fetch stock data",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchStock();
    fetchFinishedProducts();
    fetchProductionOutputs();
  }, [typeFilter]);

  // Open reorder level dialog
  const openReorderDialog = (item: StockItem) => {
    setSelectedItem(item);
    setNewReorderLevel(item.reorder_level);
    setIsReorderOpen(true);
  };

  // Handle reorder level update
  const handleUpdateReorderLevel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem) return;

    setIsSaving(true);

    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${API_URL}/materials/${selectedItem.id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            name: selectedItem.name,
            type: selectedItem.type,
            unit: selectedItem.unit,
            reorder_level: newReorderLevel,
          }),
        }
      );

      const data = await response.json();

      if (data.success) {
        toast({
          title: "Success",
          description: "Reorder level updated successfully",
        });
        setIsReorderOpen(false);
        fetchStock();
      } else {
        toast({
          title: "Error",
          description: data.message || "Failed to update reorder level",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Update reorder level error:", error);
      toast({
        title: "Error",
        description: "Unable to update reorder level",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  // Fetch finished products
  const fetchFinishedProducts = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_URL}/packing/finished-products`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (data.success) {
        setFinishedProducts(data.data);
      }
    } catch (error) {
      console.error("Fetch finished products error:", error);
    }
  };

  // Fetch production outputs
  const fetchProductionOutputs = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_URL}/packing/production-outputs`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (data.success) {
        setProductionOutputs(data.data);
      }
    } catch (error) {
      console.error("Fetch production outputs error:", error);
    }
  };

  // Handle production output submission
  const handleProductionOutputSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!productionForm.packing_material_id || !productionForm.product_id ||
      productionForm.product_quantity <= 0 || productionForm.cost <= 0) {
      toast({
        title: "Validation Error",
        description: "Please fill all required fields with valid values",
        variant: "destructive",
      });
      return;
    }

    setIsSaving(true);

    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_URL}/packing/production-outputs`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          date: productionForm.date,
          packing_material_id: parseInt(productionForm.packing_material_id),
          product_id: parseInt(productionForm.product_id),
          product_quantity: productionForm.product_quantity,
          cost: productionForm.cost,
          notes: productionForm.notes,
        }),
      });

      const data = await response.json();

      if (data.success) {
        toast({
          title: "Success",
          description: "Production output recorded successfully",
        });
        setIsProductionOutputOpen(false);
        resetProductionForm();
        fetchStock(); // Refresh to show updated stock
        fetchProductionOutputs();
      } else {
        toast({
          title: "Error",
          description: data.message || "Failed to record production output",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Create production output error:", error);
      toast({
        title: "Error",
        description: "Unable to record production output",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const resetProductionForm = () => {
    setProductionForm({
      date: new Date().toISOString().split("T")[0],
      packing_material_id: "",
      product_id: "",
      product_quantity: 0,
      cost: 0,
      notes: "",
    });
  };


  // Filter stock items
  const filteredStock = stockItems.filter((item) => {
    const matchesSearch =
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.code.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSearch;
  });

  const totalValue = filteredStock.reduce(
    (sum, item) => sum + (item.current_stock * (item.last_purchase_price || 0)),
    0
  );
  const lowStockCount = filteredStock.filter(
    (item) => item.current_stock < item.reorder_level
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
            Total Stock Value
          </p>
          <p className="stat-card-value mt-1 text-success">
            Rs. {totalValue.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
          </p>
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
        <Button onClick={() => setIsProductionOutputOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Record Production Output
        </Button>
      </div>

      {/* Update Reorder Level Dialog */}
      <Dialog open={isReorderOpen} onOpenChange={setIsReorderOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Update Reorder Level - {selectedItem?.name}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleUpdateReorderLevel} className="space-y-4 mt-4">
            {selectedItem && (
              <div className="p-3 rounded-lg bg-muted/50 space-y-1">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Material Code:</span>
                  <span className="font-mono font-medium">{selectedItem.code}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Current Stock:</span>
                  <span className="font-semibold">{selectedItem.current_stock} {selectedItem.unit}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Current Reorder Level:</span>
                  <span className="font-medium">{selectedItem.reorder_level} {selectedItem.unit}</span>
                </div>
              </div>
            )}

            <div className="space-y-2">
              <Label>New Reorder Level *</Label>
              <Input
                type="number"
                step="0.01"
                placeholder="0"
                value={newReorderLevel || ""}
                onChange={(e) => setNewReorderLevel(parseFloat(e.target.value) || 0)}
                required
                min="0"
              />
              <p className="text-xs text-muted-foreground">
                Set the minimum stock level before reorder alert
              </p>
            </div>

            <div className="flex justify-end gap-2 mt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsReorderOpen(false)}
                disabled={isSaving}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSaving}>
                {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Update Reorder Level
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Loading State */}
      {isLoading && (
        <div className="flex justify-center items-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      )}

      {/* Stock Table */}
      {!isLoading && (
        <div className="bg-card rounded-lg border border-border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Material Name</th>
                  <th>Type</th>
                  <th>Current Stock</th>
                  <th>Reorder Level</th>
                  <th>Last Price</th>
                  <th>Unit</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredStock.map((item) => {
                  const isLowStock = item.current_stock < item.reorder_level;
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
                            typeLabels[item.type as keyof typeof typeLabels]?.className || "bg-muted text-muted-foreground"
                          )}
                        >
                          {typeLabels[item.type as keyof typeof typeLabels]?.label || item.type}
                        </span>
                      </td>
                      <td>
                        <span
                          className={cn(
                            "font-bold text-lg",
                            isLowStock ? "text-destructive" : "text-success"
                          )}
                        >
                          {item.current_stock}
                        </span>
                      </td>
                      <td className="text-muted-foreground">
                        {item.reorder_level}
                      </td>
                      <td className="text-muted-foreground">
                        {item.last_purchase_price && item.last_purchase_price > 0
                          ? `Rs. ${Number(item.last_purchase_price).toFixed(2)}`
                          : "N/A"}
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
                      <td>
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => openReorderDialog(item)}
                            title="Update Reorder Level"
                          >
                            <Settings className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Empty State */}
      {!isLoading && filteredStock.length === 0 && (
        <div className="text-center py-12">
          <p className="text-muted-foreground">No stock items found</p>
        </div>
      )}

      {/* Production Output Dialog */}
      <Dialog open={isProductionOutputOpen} onOpenChange={setIsProductionOutputOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <PackageCheck className="h-5 w-5 text-primary" />
              Record Production Output
            </DialogTitle>
            <DialogDescription>
              Record production cost from packing materials
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleProductionOutputSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label>Date *</Label>
              <Input
                type="date"
                value={productionForm.date}
                onChange={(e) =>
                  setProductionForm({ ...productionForm, date: e.target.value })
                }
                required
              />
            </div>

            <div className="space-y-2">
              <Label>Packing Material *</Label>
              <Select
                value={productionForm.packing_material_id}
                onValueChange={(value) =>
                  setProductionForm({ ...productionForm, packing_material_id: value })
                }
                required
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select packing material" />
                </SelectTrigger>
                <SelectContent>
                  {stockItems
                    .filter((item) => item.type === "packing")
                    .map((material) => (
                      <SelectItem key={material.id} value={material.id.toString()}>
                        {material.name} ({material.code}) - Stock: {material.current_stock} {material.unit}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                Select which packing material to deduct from
              </p>
            </div>

            <div className="space-y-2">
              <Label>Product Name *</Label>
              <Select
                value={productionForm.product_id}
                onValueChange={(value) =>
                  setProductionForm({ ...productionForm, product_id: value })
                }
                required
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select product" />
                </SelectTrigger>
                <SelectContent>
                  {finishedProducts.map((product) => (
                    <SelectItem key={product.id} value={product.id.toString()}>
                      {product.name} ({product.product_code})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Product Quantity *</Label>
              <Input
                type="number"
                placeholder="0"
                value={productionForm.product_quantity || ""}
                onChange={(e) =>
                  setProductionForm({
                    ...productionForm,
                    product_quantity: parseInt(e.target.value) || 0,
                  })
                }
                required
                min="1"
              />
              <p className="text-xs text-muted-foreground">
                Quantity of product produced
              </p>
            </div>

            <div className="space-y-2">
              <Label>Cost *</Label>
              <Input
                type="number"
                step="0.01"
                placeholder="0.00"
                value={productionForm.cost || ""}
                onChange={(e) =>
                  setProductionForm({
                    ...productionForm,
                    cost: parseFloat(e.target.value) || 0,
                  })
                }
                required
                min="0.01"
              />
              <p className="text-xs text-muted-foreground">
                Production cost amount (will be deducted from packing material stock)
              </p>
            </div>

            <div className="space-y-2">
              <Label>Notes</Label>
              <Textarea
                placeholder="e.g., Production batch notes..."
                value={productionForm.notes}
                onChange={(e) =>
                  setProductionForm({ ...productionForm, notes: e.target.value })
                }
                rows={3}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsProductionOutputOpen(false)}
                disabled={isSaving}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSaving}>
                {isSaving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                <PackageCheck className="h-4 w-4 mr-2" />
                Record Output
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}