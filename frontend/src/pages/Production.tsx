import { useState } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus, Trash2, Save, Search, Filter } from "lucide-react";
import { cn } from "@/lib/utils";

interface MaterialUsed {
  id: string;
  materialId: string;
  materialName: string;
  qty: number;
  unit: string;
  stockAvailable: number;
}

const mockMaterials = [
  { id: "1", name: "PP Virgin", unit: "kg", stock: 250 },
  { id: "2", name: "HDPE Raw", unit: "kg", stock: 180 },
  { id: "3", name: "Blue Masterbatch", unit: "kg", stock: 15 },
  { id: "4", name: "Red Masterbatch", unit: "kg", stock: 35 },
];

const mockMachines = [
  { id: "1", name: "Machine 1", code: "MCH-001", status: "running" },
  { id: "2", name: "Machine 2", code: "MCH-002", status: "idle" },
];

const mockMolds = [
  { id: "1", name: "Baby Plate", code: "MOLD-BABYPLATE-01" },
  { id: "2", name: "Container Lid 500ml", code: "MOLD-CONLID500-01" },
  { id: "3", name: "Water Bottle Cap", code: "MOLD-BOTCAP-01" },
];

const recentJobs = [
  {
    id: "1",
    jobNumber: "JOB-2024-0145",
    date: "2024-01-13",
    machine: "Machine 1",
    mold: "Baby Plate",
    product: "Baby Plate Red",
    goodQty: 450,
    damageQty: 12,
  },
  {
    id: "2",
    jobNumber: "JOB-2024-0144",
    date: "2024-01-13",
    machine: "Machine 2",
    mold: "Container Lid",
    product: "500ml Container Lid",
    goodQty: 820,
    damageQty: 8,
  },
];

export default function Production() {
  const [materialsUsed, setMaterialsUsed] = useState<MaterialUsed[]>([
    {
      id: "1",
      materialId: "",
      materialName: "",
      qty: 0,
      unit: "kg",
      stockAvailable: 0,
    },
  ]);

  const addMaterialRow = () => {
    setMaterialsUsed([
      ...materialsUsed,
      {
        id: Date.now().toString(),
        materialId: "",
        materialName: "",
        qty: 0,
        unit: "kg",
        stockAvailable: 0,
      },
    ]);
  };

  const removeMaterialRow = (id: string) => {
    if (materialsUsed.length > 1) {
      setMaterialsUsed(materialsUsed.filter((m) => m.id !== id));
    }
  };

  const updateMaterial = (id: string, materialId: string) => {
    const material = mockMaterials.find((m) => m.id === materialId);
    setMaterialsUsed(
      materialsUsed.map((m) =>
        m.id === id
          ? {
              ...m,
              materialId,
              materialName: material?.name || "",
              unit: material?.unit || "kg",
              stockAvailable: material?.stock || 0,
            }
          : m
      )
    );
  };

  return (
    <AppLayout
      title="Production Entry"
      subtitle="Record daily production and material usage"
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Production Form - Left 2 columns */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>New Production Job</CardTitle>
            </CardHeader>
            <CardContent>
              <form className="space-y-6">
                {/* Top Row */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label>Date</Label>
                    <Input
                      type="date"
                      defaultValue={new Date().toISOString().split("T")[0]}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Job Number</Label>
                    <Input
                      value="JOB-2024-0146"
                      disabled
                      className="bg-muted font-mono"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Operator</Label>
                    <Select>
                      <SelectTrigger>
                        <SelectValue placeholder="Select operator" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1">John Smith</SelectItem>
                        <SelectItem value="2">Mike Johnson</SelectItem>
                        <SelectItem value="3">Sarah Williams</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Machine & Mold */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Machine</Label>
                    <Select>
                      <SelectTrigger>
                        <SelectValue placeholder="Select machine" />
                      </SelectTrigger>
                      <SelectContent>
                        {mockMachines.map((machine) => (
                          <SelectItem key={machine.id} value={machine.id}>
                            <div className="flex items-center gap-2">
                              <span
                                className={cn(
                                  "w-2 h-2 rounded-full",
                                  machine.status === "running"
                                    ? "bg-success"
                                    : "bg-warning"
                                )}
                              />
                              {machine.name} ({machine.code})
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Mold</Label>
                    <Select>
                      <SelectTrigger>
                        <SelectValue placeholder="Select mold" />
                      </SelectTrigger>
                      <SelectContent>
                        {mockMolds.map((mold) => (
                          <SelectItem key={mold.id} value={mold.id}>
                            {mold.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Product Name */}
                <div className="space-y-2">
                  <Label>New Product Name</Label>
                  <Input placeholder="e.g. Baby Plate Blue" />
                </div>

                {/* Materials Used */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Label>Raw Materials Used</Label>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={addMaterialRow}
                    >
                      <Plus className="h-4 w-4 mr-1" />
                      Add Material
                    </Button>
                  </div>
                  <div className="space-y-2">
                    {materialsUsed.map((material, index) => (
                      <div
                        key={material.id}
                        className="flex items-center gap-3 p-3 rounded-lg bg-muted/50"
                      >
                        <div className="flex-1">
                          <Select
                            value={material.materialId}
                            onValueChange={(value) =>
                              updateMaterial(material.id, value)
                            }
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select material" />
                            </SelectTrigger>
                            <SelectContent>
                              {mockMaterials.map((m) => (
                                <SelectItem key={m.id} value={m.id}>
                                  {m.name} (Stock: {m.stock} {m.unit})
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="w-32">
                          <Input
                            type="number"
                            placeholder="Qty"
                            className="text-right"
                          />
                        </div>
                        <span className="text-sm text-muted-foreground w-10">
                          {material.unit}
                        </span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive"
                          onClick={() => removeMaterialRow(material.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Production Quantities */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label>Good Quantity</Label>
                    <Input
                      type="number"
                      placeholder="0"
                      className="text-lg font-semibold"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Damage Quantity</Label>
                    <Input
                      type="number"
                      placeholder="0"
                      className="text-lg"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Wastage (kg)</Label>
                    <Input type="number" placeholder="0" />
                  </div>
                </div>

                {/* Notes */}
                <div className="space-y-2">
                  <Label>Notes</Label>
                  <Textarea placeholder="Any additional notes about this production run..." />
                </div>

                {/* Submit */}
                <div className="flex justify-end">
                  <Button size="lg">
                    <Save className="h-4 w-4 mr-2" />
                    Save Production Job
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>

        {/* Recent Jobs - Right column */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Today's Jobs</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {recentJobs.map((job) => (
                <div
                  key={job.id}
                  className="p-4 rounded-lg bg-muted/50 border border-border"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-mono text-sm font-medium text-primary">
                      {job.jobNumber}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {job.date}
                    </span>
                  </div>
                  <p className="font-medium mb-1">{job.product}</p>
                  <p className="text-sm text-muted-foreground mb-3">
                    {job.machine} • {job.mold}
                  </p>
                  <div className="flex gap-4 text-sm">
                    <span className="text-success font-medium">
                      ✓ {job.goodQty} good
                    </span>
                    <span className="text-destructive font-medium">
                      ✗ {job.damageQty} damage
                    </span>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Stock Summary</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {mockMaterials.slice(0, 4).map((material) => (
                  <div
                    key={material.id}
                    className="flex items-center justify-between"
                  >
                    <span className="text-sm">{material.name}</span>
                    <span
                      className={cn(
                        "font-medium text-sm",
                        material.stock < 50 ? "text-destructive" : "text-success"
                      )}
                    >
                      {material.stock} {material.unit}
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </AppLayout>
  );
}
