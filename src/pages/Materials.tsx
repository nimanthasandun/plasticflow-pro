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
} from "lucide-react";
import { cn } from "@/lib/utils";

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

const mockMaterials: Material[] = [
  {
    id: "1",
    code: "PP-001",
    name: "PP Virgin",
    type: "virgin",
    unit: "kg",
    currentStock: 250,
    reorderLevel: 100,
    purchasePrice: 95,
    supplier: "Plastics India Ltd",
  },
  {
    id: "2",
    code: "HDPE-001",
    name: "HDPE Raw",
    type: "raw",
    unit: "kg",
    currentStock: 180,
    reorderLevel: 80,
    purchasePrice: 85,
    supplier: "Polymer World",
  },
  {
    id: "3",
    code: "COLOR-BLUE-002",
    name: "Blue Masterbatch",
    type: "colour",
    unit: "kg",
    currentStock: 15,
    reorderLevel: 20,
    purchasePrice: 280,
    supplier: "Color Masters",
  },
  {
    id: "4",
    code: "COLOR-RED-001",
    name: "Red Masterbatch",
    type: "colour",
    unit: "kg",
    currentStock: 35,
    reorderLevel: 20,
    purchasePrice: 290,
    supplier: "Color Masters",
  },
  {
    id: "5",
    code: "PACK-001",
    name: "Polythene Bags 12x18",
    type: "packing",
    unit: "pcs",
    currentStock: 450,
    reorderLevel: 500,
    purchasePrice: 2.5,
    supplier: "Pack Solutions",
  },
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
  const [isAddOpen, setIsAddOpen] = useState(false);

  const filteredMaterials = mockMaterials.filter((material) => {
    const matchesSearch =
      material.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      material.code.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType = typeFilter === "all" || material.type === typeFilter;
    return matchesSearch && matchesType;
  });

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
          <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Add Material
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Add New Material</DialogTitle>
              </DialogHeader>
              <form className="grid grid-cols-2 gap-4 mt-4">
                <div className="space-y-2">
                  <Label>Material Name</Label>
                  <Input placeholder="e.g. PP Virgin Grade A" />
                </div>
                <div className="space-y-2">
                  <Label>Material Code</Label>
                  <Input placeholder="Auto-generated" disabled className="bg-muted" />
                </div>
                <div className="space-y-2">
                  <Label>Type</Label>
                  <Select>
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
                  <Label>Unit</Label>
                  <Select>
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
                <div className="space-y-2">
                  <Label>Opening Stock</Label>
                  <Input type="number" placeholder="0" />
                </div>
                <div className="space-y-2">
                  <Label>Reorder Level</Label>
                  <Input type="number" placeholder="0" />
                </div>
                <div className="space-y-2">
                  <Label>Purchase Price (per unit)</Label>
                  <Input type="number" placeholder="0.00" />
                </div>
                <div className="space-y-2">
                  <Label>Default Supplier</Label>
                  <Select>
                    <SelectTrigger>
                      <SelectValue placeholder="Select supplier" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">Plastics India Ltd</SelectItem>
                      <SelectItem value="2">Polymer World</SelectItem>
                      <SelectItem value="3">Color Masters</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="col-span-2 flex justify-end gap-2 mt-4">
                  <Button variant="outline" onClick={() => setIsAddOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit">Save Material</Button>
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
                  <td>₹{material.purchasePrice.toFixed(2)}</td>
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
