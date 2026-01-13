import { useState } from "react";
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
  Download,
  Upload,
  Edit2,
  ArrowUpCircle,
  ArrowDownCircle,
  PackagePlus,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface MaterialTemplate {
  id: string;
  code: string;
  name: string;
  type: "virgin" | "raw" | "colour" | "additive" | "packing";
  unit: string;
  reorderLevel: number;
}

interface InventoryRecord {
  id: string;
  materialId: string;
  quantity: number;
  purchasePrice: number;
  supplier: string;
  date: string;
}

interface Material {
  id: string;
  code: string;
  name: string;
  type: "virgin" | "raw" | "colour" | "additive" | "packing";
  unit: string;
  currentStock: number;
  reorderLevel: number;
  purchasePrice: number;
  supplier: string;
}

// Mock material templates
const mockMaterialTemplates: MaterialTemplate[] = [
  {
    id: "1",
    code: "PP-001",
    name: "PP Virgin",
    type: "virgin",
    unit: "kg",
    reorderLevel: 100,
  },
  {
    id: "2",
    code: "HDPE-001",
    name: "HDPE Raw",
    type: "raw",
    unit: "kg",
    reorderLevel: 80,
  },
  {
    id: "3",
    code: "COLOR-BLUE-002",
    name: "Blue Masterbatch",
    type: "colour",
    unit: "kg",
    reorderLevel: 20,
  },
  {
    id: "4",
    code: "COLOR-RED-001",
    name: "Red Masterbatch",
    type: "colour",
    unit: "kg",
    reorderLevel: 20,
  },
  {
    id: "5",
    code: "PACK-001",
    name: "Polythene Bags 12x18",
    type: "packing",
    unit: "pcs",
    reorderLevel: 500,
  },
];

// Mock inventory records
const mockInventoryRecords: InventoryRecord[] = [
  {
    id: "1",
    materialId: "1",
    quantity: 250,
    purchasePrice: 95,
    supplier: "Plastics India Ltd",
    date: "2024-01-10",
  },
  {
    id: "2",
    materialId: "2",
    quantity: 180,
    purchasePrice: 85,
    supplier: "Polymer World",
    date: "2024-01-11",
  },
  {
    id: "3",
    materialId: "3",
    quantity: 15,
    purchasePrice: 280,
    supplier: "Color Masters",
    date: "2024-01-12",
  },
  {
    id: "4",
    materialId: "4",
    quantity: 35,
    purchasePrice: 290,
    supplier: "Color Masters",
    date: "2024-01-12",
  },
  {
    id: "5",
    materialId: "5",
    quantity: 450,
    purchasePrice: 2.5,
    supplier: "Pack Solutions",
    date: "2024-01-13",
  },
];

const mockSuppliers = [
  { id: "1", name: "Plastics India Ltd" },
  { id: "2", name: "Polymer World" },
  { id: "3", name: "Color Masters" },
  { id: "4", name: "Pack Solutions" },
];

const typeLabels = {
  virgin: { label: "Virgin", className: "bg-primary/10 text-primary" },
  raw: { label: "Raw", className: "bg-accent/10 text-accent" },
  colour: { label: "Colour", className: "bg-info/10 text-info" },
  additive: { label: "Additive", className: "bg-warning/10 text-warning" },
  packing: { label: "Packing", className: "bg-muted text-muted-foreground" },
};

export default function Materials() {
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [isDefineCodeOpen, setIsDefineCodeOpen] = useState(false);
  const [isAddInventoryOpen, setIsAddInventoryOpen] = useState(false);
  const [materialTemplates, setMaterialTemplates] = useState<MaterialTemplate[]>(
    mockMaterialTemplates
  );
  const [inventoryRecords, setInventoryRecords] = useState<InventoryRecord[]>(
    mockInventoryRecords
  );

  // Form states for Define Material Code
  const [newMaterialName, setNewMaterialName] = useState("");
  const [newMaterialType, setNewMaterialType] = useState("");
  const [newMaterialUnit, setNewMaterialUnit] = useState("");
  const [newMaterialReorderLevel, setNewMaterialReorderLevel] = useState(0);

  // Form states for Add Inventory
  const [selectedMaterialId, setSelectedMaterialId] = useState("");
  const [inventoryQuantity, setInventoryQuantity] = useState(0);
  const [inventoryPrice, setInventoryPrice] = useState(0);
  const [inventorySupplierId, setInventorySupplierId] = useState("");

  // Calculate materials with current stock
  const materials: Material[] = materialTemplates.map((template) => {
    const records = inventoryRecords.filter((r) => r.materialId === template.id);
    const currentStock = records.reduce((sum, r) => sum + r.quantity, 0);
    const latestRecord = records[records.length - 1];

    return {
      id: template.id,
      code: template.code,
      name: template.name,
      type: template.type,
      unit: template.unit,
      currentStock,
      reorderLevel: template.reorderLevel,
      purchasePrice: latestRecord?.purchasePrice || 0,
      supplier: latestRecord?.supplier || "N/A",
    };
  });

  const filteredMaterials = materials.filter((material) => {
    const matchesSearch =
      material.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      material.code.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType = typeFilter === "all" || material.type === typeFilter;
    return matchesSearch && matchesType;
  });

  const handleDefineCode = (e: React.FormEvent) => {
    e.preventDefault();

    // Generate code based on type
    const typePrefix = newMaterialType.toUpperCase();
    const existingCodes = materialTemplates
      .filter((m) => m.type === newMaterialType)
      .map((m) => m.code);

    let codeNumber = 1;
    let newCode = `${typePrefix}-${String(codeNumber).padStart(3, "0")}`;

    while (existingCodes.includes(newCode)) {
      codeNumber++;
      newCode = `${typePrefix}-${String(codeNumber).padStart(3, "0")}`;
    }

    const newTemplate: MaterialTemplate = {
      id: Date.now().toString(),
      code: newCode,
      name: newMaterialName,
      type: newMaterialType as MaterialTemplate["type"],
      unit: newMaterialUnit,
      reorderLevel: newMaterialReorderLevel,
    };

    setMaterialTemplates([...materialTemplates, newTemplate]);

    // Reset form
    setNewMaterialName("");
    setNewMaterialType("");
    setNewMaterialUnit("");
    setNewMaterialReorderLevel(0);
    setIsDefineCodeOpen(false);
  };

  const handleAddInventory = (e: React.FormEvent) => {
    e.preventDefault();

    const supplier = mockSuppliers.find((s) => s.id === inventorySupplierId);

    const newRecord: InventoryRecord = {
      id: Date.now().toString(),
      materialId: selectedMaterialId,
      quantity: inventoryQuantity,
      purchasePrice: inventoryPrice,
      supplier: supplier?.name || "",
      date: new Date().toISOString().split("T")[0],
    };

    setInventoryRecords([...inventoryRecords, newRecord]);

    // Reset form
    setSelectedMaterialId("");
    setInventoryQuantity(0);
    setInventoryPrice(0);
    setInventorySupplierId("");
    setIsAddInventoryOpen(false);
  };

  const selectedMaterial = materialTemplates.find(
    (m) => m.id === selectedMaterialId
  );

  return (
    <AppLayout
      title="Raw Materials"
      subtitle="Manage your raw material inventory"
    >
      {/* Action Bar */}
      <div className="flex flex-col md:flex-row gap-4 mb-6">
        <div className="flex-1 flex gap-4">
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
        </div>
        <div className="flex gap-2">
          <Button variant="outline">
            <Upload className="h-4 w-4 mr-2" />
            Import
          </Button>
          <Button variant="outline">
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>

          {/* Define Material Code Dialog */}
          <Dialog open={isDefineCodeOpen} onOpenChange={setIsDefineCodeOpen}>
            <DialogTrigger asChild>
              <Button variant="outline">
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
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Reorder Level *</Label>
                  <Input
                    type="number"
                    placeholder="0"
                    value={newMaterialReorderLevel}
                    onChange={(e) =>
                      setNewMaterialReorderLevel(parseInt(e.target.value) || 0)
                    }
                    required
                  />
                </div>
                <div className="flex justify-end gap-2 mt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsDefineCodeOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit">Save Material Code</Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>

          {/* Add Inventory Dialog */}
          <Dialog open={isAddInventoryOpen} onOpenChange={setIsAddInventoryOpen}>
            <DialogTrigger asChild>
              <Button>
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
                      {materialTemplates.map((template) => (
                        <SelectItem key={template.id} value={template.id}>
                          {template.code} - {template.name}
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
                        {typeLabels[selectedMaterial.type].label}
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
                      placeholder="0"
                      value={inventoryQuantity}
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
                      value={inventoryPrice}
                      onChange={(e) =>
                        setInventoryPrice(parseFloat(e.target.value) || 0)
                      }
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Supplier *</Label>
                  <Select
                    value={inventorySupplierId}
                    onValueChange={setInventorySupplierId}
                    required
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select supplier" />
                    </SelectTrigger>
                    <SelectContent>
                      {mockSuppliers.map((supplier) => (
                        <SelectItem key={supplier.id} value={supplier.id}>
                          {supplier.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex justify-end gap-2 mt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsAddInventoryOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit">Add to Inventory</Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Materials Table */}
      <div className="bg-card rounded-lg border border-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Name</th>
                <th>Type</th>
                <th>Current Stock</th>
                <th>Reorder Level</th>
                <th>Price/Unit</th>
                <th>Supplier</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredMaterials.map((material) => (
                <tr key={material.id}>
                  <td className="font-mono font-medium text-primary">
                    {material.code}
                  </td>
                  <td className="font-medium">{material.name}</td>
                  <td>
                    <span
                      className={cn(
                        "status-badge",
                        typeLabels[material.type].className
                      )}
                    >
                      {typeLabels[material.type].label}
                    </span>
                  </td>
                  <td>
                    <span
                      className={cn(
                        "font-semibold",
                        material.currentStock < material.reorderLevel
                          ? "text-destructive"
                          : "text-success"
                      )}
                    >
                      {material.currentStock} {material.unit}
                    </span>
                  </td>
                  <td className="text-muted-foreground">
                    {material.reorderLevel} {material.unit}
                  </td>
                  <td>
                    {material.purchasePrice > 0
                      ? `Rs. ${material.purchasePrice.toFixed(2)}`
                      : "N/A"}
                  </td>
                  <td className="text-muted-foreground">{material.supplier}</td>
                  <td>
                    <div className="flex items-center gap-1">
                      <Button variant="ghost" size="icon" className="h-8 w-8">
                        <Edit2 className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-success hover:text-success"
                      >
                        <ArrowUpCircle className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive hover:text-destructive"
                      >
                        <ArrowDownCircle className="h-4 w-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AppLayout>
  );
}
