import { useState, useEffect } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import {
  Plus,
  Search,
  Filter,
  PackagePlus,
  Loader2,
  Edit2,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { Textarea } from "@/components/ui/textarea";

interface Material {
  id: number;
  code: string;
  name: string;
  type: "virgin" | "raw" | "colour" | "additive" | "packing";
  unit: string;
  reorder_level: number;
}

interface Transaction {
  id: number;
  material_id: number;
  material_code: string;
  material_name: string;
  transaction_type: string;
  quantity: number;
  purchase_price: number;
  payment_method: "cash" | "credit";
  supplier_id: number | null;
  supplier_name: string | null;
  transaction_date: string;
  notes: string | null;
}

interface Supplier {
  id: number;
  name: string;
}

const API_URL = "http://localhost:5000/api";

const typeLabels = {
  virgin: { label: "Virgin", className: "bg-primary/10 text-primary" },
  raw: { label: "Raw", className: "bg-accent/10 text-accent" },
  colour: { label: "Colour", className: "bg-info/10 text-info" },
  additive: { label: "Additive", className: "bg-warning/10 text-warning" },
  packing: { label: "Packing", className: "bg-muted text-muted-foreground" },
};

export default function Materials() {
  const [materials, setMaterials] = useState<Material[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [isDefineCodeOpen, setIsDefineCodeOpen] = useState(false);
  const [isAddInventoryOpen, setIsAddInventoryOpen] = useState(false);
  const [isEditTransactionOpen, setIsEditTransactionOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null);
  const { toast } = useToast();

  // Form states for Define Material Code
  const [newMaterialName, setNewMaterialName] = useState("");
  const [newMaterialType, setNewMaterialType] = useState("");
  const [newMaterialUnit, setNewMaterialUnit] = useState("");
  const [newMaterialReorderLevel, setNewMaterialReorderLevel] = useState(0);

  // Form states for Add Inventory
  const [selectedMaterialId, setSelectedMaterialId] = useState("");
  const [inventoryQuantity, setInventoryQuantity] = useState(0);
  const [inventoryPrice, setInventoryPrice] = useState(0);
  const [inventoryPaymentMethod, setInventoryPaymentMethod] = useState<"cash" | "credit">("cash");
  const [inventorySupplierId, setInventorySupplierId] = useState("");
  const [inventoryDate, setInventoryDate] = useState(new Date().toISOString().split("T")[0]);
  const [inventoryNumber, setInventoryNumber] = useState("");
  const [inventoryNotes, setInventoryNotes] = useState("");

  // Form states for Edit Transaction
  const [editQuantity, setEditQuantity] = useState(0);
  const [editPrice, setEditPrice] = useState(0);
  const [editPaymentMethod, setEditPaymentMethod] = useState<"cash" | "credit">("cash");
  const [editSupplierId, setEditSupplierId] = useState("");
  const [editDate, setEditDate] = useState("");
  const [editNotes, setEditNotes] = useState("");

  // Fetch all transactions
  const fetchTransactions = async () => {
    setIsLoading(true);
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_URL}/materials/all-transactions`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();
      if (data.success) {
        setTransactions(data.data);
      }
    } catch (error) {
      console.error("Fetch transactions error:", error);
      toast({
        title: "Error",
        description: "Unable to fetch transactions",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Fetch materials
  const fetchMaterials = async () => {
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
        setMaterials(data.data);
      }
    } catch (error) {
      console.error("Fetch materials error:", error);
    }
  };

  // Fetch suppliers
  const fetchSuppliers = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_URL}/partners?type=supplier`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();
      if (data.success) {
        setSuppliers(data.data);
      }
    } catch (error) {
      console.error("Fetch suppliers error:", error);
    }
  };

  useEffect(() => {
    fetchMaterials();
    fetchSuppliers();
    fetchTransactions();
  }, [typeFilter]);

  // Create material
  const handleDefineCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_URL}/materials`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: newMaterialName,
          type: newMaterialType,
          unit: newMaterialUnit,
          reorder_level: newMaterialReorderLevel,
        }),
      });

      const data = await response.json();

      if (data.success) {
        toast({
          title: "Success",
          description: `Material code ${data.data.code} created successfully`,
        });
        setIsDefineCodeOpen(false);
        resetDefineCodeForm();
        fetchMaterials();
      } else {
        toast({
          title: "Error",
          description: data.message || "Failed to create material",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Create material error:", error);
      toast({
        title: "Error",
        description: "Unable to create material",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  // Add inventory
  const handleAddInventory = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${API_URL}/materials/${selectedMaterialId}/add-stock`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            quantity: inventoryQuantity,
            purchase_price: inventoryPrice,
            payment_method: inventoryPaymentMethod,
            supplier_id: inventorySupplierId || null,
            transaction_date: inventoryDate,
            inventory_number: inventoryNumber || null,
            notes: inventoryNotes,
          }),
        }
      );

      const data = await response.json();

      if (data.success) {
        toast({
          title: "Success",
          description: "Inventory added successfully",
        });
        setIsAddInventoryOpen(false);
        resetInventoryForm();
        fetchTransactions();
      } else {
        toast({
          title: "Error",
          description: data.message || "Failed to add inventory",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Add inventory error:", error);
      toast({
        title: "Error",
        description: "Unable to add inventory",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  // Update transaction
  const handleUpdateTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTransaction) return;

    setIsSaving(true);

    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${API_URL}/materials/transactions/${selectedTransaction.id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            quantity: editQuantity,
            purchase_price: editPrice,
            payment_method: editPaymentMethod,
            supplier_id: editSupplierId || null,
            transaction_date: editDate,
            notes: editNotes,
          }),
        }
      );

      const data = await response.json();

      if (data.success) {
        toast({
          title: "Success",
          description: "Transaction updated successfully",
        });
        setIsEditTransactionOpen(false);
        setSelectedTransaction(null);
        fetchTransactions();
      } else {
        toast({
          title: "Error",
          description: data.message || "Failed to update transaction",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Update transaction error:", error);
      toast({
        title: "Error",
        description: "Unable to update transaction",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  // Delete transaction
  const handleDeleteTransaction = async (transactionId: number) => {
    if (!confirm("Are you sure you want to delete this transaction?")) return;

    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${API_URL}/materials/transactions/${transactionId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (data.success) {
        toast({
          title: "Success",
          description: "Transaction deleted successfully",
        });
        fetchTransactions();
      } else {
        toast({
          title: "Error",
          description: data.message || "Failed to delete transaction",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Delete transaction error:", error);
      toast({
        title: "Error",
        description: "Unable to delete transaction",
        variant: "destructive",
      });
    }
  };

  // Open edit dialog
  const openEditDialog = (transaction: Transaction) => {
    setSelectedTransaction(transaction);
    setEditQuantity(transaction.quantity);
    setEditPrice(transaction.purchase_price);
    setEditPaymentMethod(transaction.payment_method || "cash");
    setEditSupplierId(transaction.supplier_id?.toString() || "");
    setEditDate(transaction.transaction_date);
    setEditNotes(transaction.notes || "");
    setIsEditTransactionOpen(true);
  };

  // Reset forms
  const resetDefineCodeForm = () => {
    setNewMaterialName("");
    setNewMaterialType("");
    setNewMaterialUnit("");
    setNewMaterialReorderLevel(0);
  };

  const resetInventoryForm = () => {
    setSelectedMaterialId("");
    setInventoryQuantity(0);
    setInventoryPrice(0);
    setInventoryPaymentMethod("cash");
    setInventorySupplierId("");
    setInventoryDate(new Date().toISOString().split("T")[0]);
    setInventoryNumber("");
    setInventoryNotes("");
  };

  // Filter transactions
  const filteredTransactions = transactions.filter((transaction) => {
    const matchesSearch =
      transaction.material_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      transaction.material_code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (transaction.supplier_name && transaction.supplier_name.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesSearch;
  });

  const selectedMaterial = materials.find(
    (m) => m.id.toString() === selectedMaterialId
  );

  return (
    <AppLayout
      title="Raw Materials"
      subtitle="Define material codes and manage inventory transactions"
    >
      {/* Action Bar */}
      <div className="flex flex-col md:flex-row gap-4 mb-6">
        <div className="flex-1 flex gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search materials, codes, or suppliers..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>
        <div className="flex gap-2">
          {/* Define Material Code Dialog */}
          <Dialog open={isDefineCodeOpen} onOpenChange={setIsDefineCodeOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" onClick={resetDefineCodeForm}>
                <PackagePlus className="h-4 w-4 mr-2" />
                Define Material Code
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>Define Material Code</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleDefineCode} className="space-y-4 mt-4">
                <div className="space-y-2">
                  <Label>Material Name *</Label>
                  <Input
                    placeholder="e.g. PP Virgin Grade A"
                    value={newMaterialName}
                    onChange={(e) => setNewMaterialName(e.target.value)}
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Type *</Label>
                    <Select
                      value={newMaterialType}
                      onValueChange={setNewMaterialType}
                      required
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="virgin">Virgin</SelectItem>
                        <SelectItem value="raw">Raw</SelectItem>
                        <SelectItem value="colour">Colour</SelectItem>
                        <SelectItem value="additive">Additive</SelectItem>
                        <SelectItem value="packing">Packing</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Unit *</Label>
                    <Select
                      value={newMaterialUnit}
                      onValueChange={setNewMaterialUnit}
                      required
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select unit" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="kg">Kilogram (kg)</SelectItem>
                        <SelectItem value="g">Gram (g)</SelectItem>
                        <SelectItem value="pcs">Pieces (pcs)</SelectItem>
                        <SelectItem value="ltr">Liter (ltr)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Reorder Level *</Label>
                  <Input
                    type="number"
                    placeholder="0"
                    value={newMaterialReorderLevel || ""}
                    onChange={(e) =>
                      setNewMaterialReorderLevel(parseInt(e.target.value) || 0)
                    }
                    required
                  />
                </div>
                <div className="p-3 rounded-lg bg-muted/50">
                  <p className="text-sm text-muted-foreground">
                    <strong>Note:</strong> Material code will be auto-generated (e.g., VIRGIN-001, RAW-001)
                  </p>
                </div>
                <div className="flex justify-end gap-2 mt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsDefineCodeOpen(false)}
                    disabled={isSaving}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={isSaving}>
                    {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Save Material Code
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>

          {/* Add Inventory Dialog */}
          <Dialog open={isAddInventoryOpen} onOpenChange={setIsAddInventoryOpen}>
            <DialogTrigger asChild>
              <Button onClick={resetInventoryForm}>
                <Plus className="h-4 w-4 mr-2" />
                Add Inventory
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>Add Inventory</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleAddInventory} className="space-y-4 mt-4">
                <div className="space-y-2">
                  <Label>Material Code *</Label>
                  <Select
                    value={selectedMaterialId}
                    onValueChange={setSelectedMaterialId}
                    required
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select material code" />
                    </SelectTrigger>
                    <SelectContent>
                      {materials.map((material) => (
                        <SelectItem key={material.id} value={material.id.toString()}>
                          {material.code} - {material.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {selectedMaterial && (
                  <div className="p-3 rounded-lg bg-muted/50 space-y-1">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Type:</span>
                      <span className="font-medium">
                        {typeLabels[selectedMaterial.type as keyof typeof typeLabels]?.label || selectedMaterial.type}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Unit:</span>
                      <span className="font-medium">{selectedMaterial.unit}</span>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Quantity *</Label>
                    <Input
                      type="number"
                      step="0.01"
                      placeholder="0"
                      value={inventoryQuantity || ""}
                      onChange={(e) =>
                        setInventoryQuantity(parseFloat(e.target.value) || 0)
                      }
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Purchase Price (Rs.) *</Label>
                    <Input
                      type="number"
                      step="0.01"
                      placeholder="0.00"
                      value={inventoryPrice || ""}
                      onChange={(e) =>
                        setInventoryPrice(parseFloat(e.target.value) || 0)
                      }
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Date *</Label>
                  <Input
                    type="date"
                    value={inventoryDate}
                    onChange={(e) => setInventoryDate(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label>Inventory Number</Label>
                  <Input
                    type="text"
                    placeholder="e.g. INV-2024-001 (optional)"
                    value={inventoryNumber}
                    onChange={(e) => setInventoryNumber(e.target.value)}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Payment Method *</Label>
                    <Select
                      value={inventoryPaymentMethod}
                      onValueChange={(value: "cash" | "credit") =>
                        setInventoryPaymentMethod(value)
                      }
                      required
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="cash">Cash</SelectItem>
                        <SelectItem value="credit">Credit</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>Supplier</Label>
                    <Select
                      value={inventorySupplierId}
                      onValueChange={setInventorySupplierId}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select supplier (optional)" />
                      </SelectTrigger>
                      <SelectContent>
                        {suppliers.map((supplier) => (
                          <SelectItem key={supplier.id} value={supplier.id.toString()}>
                            {supplier.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Description</Label>
                  <Textarea
                    placeholder="Add notes or description (optional)"
                    value={inventoryNotes}
                    onChange={(e) => setInventoryNotes(e.target.value)}
                    rows={3}
                  />
                </div>

                <div className="flex justify-end gap-2 mt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsAddInventoryOpen(false)}
                    disabled={isSaving}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={isSaving}>
                    {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Add to Inventory
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Edit Transaction Dialog */}
      <Dialog open={isEditTransactionOpen} onOpenChange={setIsEditTransactionOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Transaction</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleUpdateTransaction} className="space-y-4 mt-4">
            {selectedTransaction && (
              <div className="p-3 rounded-lg bg-muted/50">
                <p className="text-sm font-medium">{selectedTransaction.material_code} - {selectedTransaction.material_name}</p>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Quantity *</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={editQuantity || ""}
                  onChange={(e) => setEditQuantity(parseFloat(e.target.value) || 0)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Purchase Price (Rs.) *</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={editPrice || ""}
                  onChange={(e) => setEditPrice(parseFloat(e.target.value) || 0)}
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Date *</Label>
              <Input
                type="date"
                value={editDate}
                onChange={(e) => setEditDate(e.target.value)}
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Payment Method *</Label>
                <Select
                  value={editPaymentMethod}
                  onValueChange={(value: "cash" | "credit") =>
                    setEditPaymentMethod(value)
                  }
                  required
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="cash">Cash</SelectItem>
                    <SelectItem value="credit">Credit</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Supplier</Label>
                <Select value={editSupplierId} onValueChange={setEditSupplierId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select supplier (optional)" />
                  </SelectTrigger>
                  <SelectContent>
                    {suppliers.map((supplier) => (
                      <SelectItem key={supplier.id} value={supplier.id.toString()}>
                        {supplier.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
                rows={3}
              />
            </div>

            <div className="flex justify-end gap-2 mt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsEditTransactionOpen(false)}
                disabled={isSaving}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSaving}>
                {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Update Transaction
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

      {/* Transactions Table */}
      {!isLoading && (
        <div className="bg-card rounded-lg border border-border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Code</th>
                  <th>Material Name</th>
                  <th>Quantity</th>
                  <th>Price/Unit</th>
                  <th>Total Amount</th>
                  <th>Payment</th>
                  <th>Supplier</th>
                  <th>Description</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredTransactions.map((transaction) => (
                  <tr key={transaction.id}>
                    <td className="text-muted-foreground">
                      {new Date(transaction.transaction_date).toLocaleDateString('en-GB')}
                    </td>
                    <td className="font-mono font-medium text-primary">
                      {transaction.material_code}
                    </td>
                    <td className="font-medium">{transaction.material_name}</td>
                    <td className="font-semibold text-success">
                      {transaction.quantity}
                    </td>
                    <td className="text-muted-foreground">
                      Rs. {Number(transaction.purchase_price).toFixed(2)}
                    </td>
                    <td className="font-semibold">
                      Rs. {(transaction.quantity * transaction.purchase_price).toFixed(2)}
                    </td>
                    <td>
                      <span
                        className={cn(
                          "inline-block px-2 py-1 text-xs font-medium rounded-md",
                          transaction.payment_method === "cash"
                            ? "bg-success/10 text-success"
                            : "bg-warning/10 text-warning"
                        )}
                      >
                        {transaction.payment_method === "cash" ? "Cash" : "Credit"}
                      </span>
                    </td>
                    <td className="text-muted-foreground">
                      {transaction.supplier_name || "N/A"}
                    </td>
                    <td className="text-muted-foreground text-sm max-w-xs truncate">
                      {transaction.notes || "-"}
                    </td>
                    <td>
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => openEditDialog(transaction)}
                        >
                          <Edit2 className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive hover:text-destructive"
                          onClick={() => handleDeleteTransaction(transaction.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Empty State */}
      {!isLoading && filteredTransactions.length === 0 && (
        <div className="text-center py-12">
          <p className="text-muted-foreground">No inventory transactions found</p>
          <p className="text-sm text-muted-foreground mt-2">
            Click "Add Inventory" to record your first purchase
          </p>
        </div>
      )}
    </AppLayout>
  );
}