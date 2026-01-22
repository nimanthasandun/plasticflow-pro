import { useState, useEffect } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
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
  DialogTrigger,
} from "@/components/ui/dialog";
import { Search, Download, Loader2, Package, Plus, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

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

interface AssemblyComponent {
  product_id: number;
  quantity: number;
}

const API_URL = "http://localhost:5000/api";

export default function ProductionOutput() {
  const [products, setProducts] = useState<ProductOutput[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isAssemblyOpen, setIsAssemblyOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();

  // Assembly form state
  const [assemblyForm, setAssemblyForm] = useState({
    new_product_name: "",
    quantity: 1,
    notes: "",
  });
  const [components, setComponents] = useState<AssemblyComponent[]>([]);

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

  const addComponent = () => {
    setComponents([...components, { product_id: 0, quantity: 1 }]);
  };

  const removeComponent = (index: number) => {
    setComponents(components.filter((_, i) => i !== index));
  };

  const updateComponent = (index: number, field: keyof AssemblyComponent, value: number) => {
    const updated = [...components];
    updated[index][field] = value;
    setComponents(updated);
  };

  const validateAssembly = () => {
    if (!assemblyForm.new_product_name) {
      toast({
        title: "Validation Error",
        description: "Please enter a product name",
        variant: "destructive",
      });
      return false;
    }

    if (components.length === 0) {
      toast({
        title: "Validation Error",
        description: "Please add at least one component",
        variant: "destructive",
      });
      return false;
    }

    for (const component of components) {
      if (!component.product_id) {
        toast({
          title: "Validation Error",
          description: "Please select a product for all components",
          variant: "destructive",
        });
        return false;
      }

      const product = products.find(p => p.id === component.product_id);
      if (product) {
        const totalNeeded = component.quantity * assemblyForm.quantity;
        if (product.available_stock < totalNeeded) {
          toast({
            title: "Insufficient Stock",
            description: `${product.name}: Available ${product.available_stock}, Need ${totalNeeded}`,
            variant: "destructive",
          });
          return false;
        }
      }
    }

    return true;
  };

  const handleAssembly = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateAssembly()) return;

    setIsSaving(true);
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_URL}/production/assemblies`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          assembly_date: new Date().toISOString().split('T')[0],
          new_product_name: assemblyForm.new_product_name,
          components: components,
          quantity: assemblyForm.quantity,
          notes: assemblyForm.notes,
        }),
      });

      const data = await response.json();

      if (data.success) {
        toast({
          title: "Success",
          description: `Assembly created successfully: ${data.data.product_code}`,
        });
        setIsAssemblyOpen(false);
        resetAssemblyForm();
        fetchProducts();
      } else {
        toast({
          title: "Error",
          description: data.message || "Failed to create assembly",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Assembly error:", error);
      toast({
        title: "Error",
        description: "Unable to create assembly",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const resetAssemblyForm = () => {
    setAssemblyForm({ new_product_name: "", quantity: 1, notes: "" });
    setComponents([]);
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
        <Dialog open={isAssemblyOpen} onOpenChange={setIsAssemblyOpen}>
          <DialogTrigger asChild>
            <Button onClick={resetAssemblyForm}>
              <Package className="h-4 w-4 mr-2" />
              Assemble Products
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Assemble New Product</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleAssembly} className="space-y-4 mt-4">
              {/* New Product Info */}
              <div className="space-y-4 p-4 bg-muted/50 rounded-lg">
                <h3 className="font-semibold">New Product Details</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Product Name *</Label>
                    <Input
                      placeholder="e.g. Assembled Gift Set"
                      value={assemblyForm.new_product_name}
                      onChange={(e) =>
                        setAssemblyForm({ ...assemblyForm, new_product_name: e.target.value })
                      }
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Quantity to Assemble *</Label>
                    <Input
                      type="number"
                      min="1"
                      value={assemblyForm.quantity}
                      onChange={(e) =>
                        setAssemblyForm({ ...assemblyForm, quantity: parseInt(e.target.value) || 1 })
                      }
                      required
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Notes</Label>
                  <Input
                    placeholder="Optional notes"
                    value={assemblyForm.notes}
                    onChange={(e) =>
                      setAssemblyForm({ ...assemblyForm, notes: e.target.value })
                    }
                  />
                </div>
              </div>

              {/* Components */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold">Components</h3>
                  <Button type="button" size="sm" onClick={addComponent}>
                    <Plus className="h-4 w-4 mr-1" />
                    Add Component
                  </Button>
                </div>

                {components.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    No components added. Click "Add Component" to start.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {components.map((component, index) => {
                      const selectedProduct = products.find(p => p.id === component.product_id);
                      const totalNeeded = component.quantity * assemblyForm.quantity;
                      const hasStock = selectedProduct ? selectedProduct.available_stock >= totalNeeded : true;

                      return (
                        <div key={index} className="flex gap-2 items-start p-3 bg-card border rounded-lg">
                          <div className="flex-1 grid grid-cols-2 gap-2">
                            <div className="space-y-1">
                              <Label className="text-xs">Product</Label>
                              <Select
                                value={component.product_id.toString()}
                                onValueChange={(value) =>
                                  updateComponent(index, "product_id", parseInt(value))
                                }
                              >
                                <SelectTrigger>
                                  <SelectValue placeholder="Select product" />
                                </SelectTrigger>
                                <SelectContent>
                                  {products.map((product) => (
                                    <SelectItem key={product.id} value={product.id.toString()}>
                                      {product.name} (Stock: {product.available_stock})
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                            <div className="space-y-1">
                              <Label className="text-xs">Qty per Assembly</Label>
                              <Input
                                type="number"
                                min="1"
                                value={component.quantity}
                                onChange={(e) =>
                                  updateComponent(index, "quantity", parseInt(e.target.value) || 1)
                                }
                              />
                            </div>
                          </div>
                          {selectedProduct && (
                            <div className="text-xs space-y-1 min-w-[120px]">
                              <div className="text-muted-foreground">Total needed:</div>
                              <div className={cn(
                                "font-semibold",
                                hasStock ? "text-success" : "text-destructive"
                              )}>
                                {totalNeeded} / {selectedProduct.available_stock}
                              </div>
                            </div>
                          )}
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => removeComponent(index)}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsAssemblyOpen(false)}
                  disabled={isSaving}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isSaving}>
                  {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Create Assembly
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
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
                          {(item.total_produced || 0).toLocaleString()}
                        </td>
                        <td className="font-mono text-muted-foreground">
                          {(item.sold_qty || 0).toLocaleString()}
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
                            {(item.available_stock || 0).toLocaleString()}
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