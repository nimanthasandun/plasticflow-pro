import { useState, useEffect } from "react";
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
import { Plus, Trash2, Save, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

interface MaterialUsed {
  id: string;
  material_id: string;
  materialName: string;
  quantity: number;
  unit: string;
  stockAvailable: number;
}

interface Material {
  id: number;
  name: string;
  code: string;
  unit: string;
  current_stock: number;
}

interface Machine {
  id: number;
  name: string;
  code: string;
  status: string;
}

interface Mold {
  id: number;
  name: string;
  code: string;
}

interface Operator {
  id: number;
  name: string;
  employee_code: string;
}

interface RecentJob {
  id: number;
  job_number: string;
  job_date: string;
  machine_name: string;
  mold_name: string;
  product_name: string;
  good_qty: number;
  damage_qty: number;
}

const API_URL = "http://localhost:5000/api";

export default function Production() {
  const [materials, setMaterials] = useState<Material[]>([]);
  const [machines, setMachines] = useState<Machine[]>([]);
  const [molds, setMolds] = useState<Mold[]>([]);
  const [operators, setOperators] = useState<Operator[]>([]);
  const [recentJobs, setRecentJobs] = useState<RecentJob[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();

  const [formData, setFormData] = useState({
    job_date: new Date().toISOString().split("T")[0],
    machine_id: "",
    mold_id: "",
    operator_id: "",
    product_name: "",
    good_qty: 0,
    damage_qty: 0,
    wastage_qty: 0,
    notes: "",
  });

  const [materialsUsed, setMaterialsUsed] = useState<MaterialUsed[]>([
    {
      id: "1",
      material_id: "",
      materialName: "",
      quantity: 0,
      unit: "kg",
      stockAvailable: 0,
    },
  ]);

  // Fetch all data
  useEffect(() => {
    fetchMaterials();
    fetchMachines();
    fetchMolds();
    fetchOperators();
    fetchRecentJobs();
  }, []);

  const fetchMaterials = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_URL}/materials`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (data.success) setMaterials(data.data);
    } catch (error) {
      console.error("Fetch materials error:", error);
    }
  };

  const fetchMachines = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_URL}/machines`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (data.success) setMachines(data.data);
    } catch (error) {
      console.error("Fetch machines error:", error);
    }
  };

  const fetchMolds = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_URL}/molds`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (data.success) setMolds(data.data);
    } catch (error) {
      console.error("Fetch molds error:", error);
    }
  };

  const fetchOperators = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_URL}/operators?status=active`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (data.success) setOperators(data.data);
    } catch (error) {
      console.error("Fetch operators error:", error);
    }
  };

  const fetchRecentJobs = async () => {
    try {
      const token = localStorage.getItem("token");
      const today = new Date().toISOString().split("T")[0];
      const response = await fetch(`${API_URL}/production?date=${today}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (data.success) setRecentJobs(data.data);
    } catch (error) {
      console.error("Fetch recent jobs error:", error);
    }
  };

  const addMaterialRow = () => {
    setMaterialsUsed([
      ...materialsUsed,
      {
        id: Date.now().toString(),
        material_id: "",
        materialName: "",
        quantity: 0,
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
    const material = materials.find((m) => m.id.toString() === materialId);
    setMaterialsUsed(
      materialsUsed.map((m) =>
        m.id === id
          ? {
              ...m,
              material_id: materialId,
              materialName: material?.name || "",
              unit: material?.unit || "kg",
              stockAvailable: material?.current_stock || 0,
            }
          : m
      )
    );
  };

  const updateMaterialQuantity = (id: string, quantity: number) => {
    setMaterialsUsed(
      materialsUsed.map((m) => (m.id === id ? { ...m, quantity } : m))
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      const token = localStorage.getItem("token");

      // Validate materials
      const validMaterials = materialsUsed.filter(
        (m) => m.material_id && m.quantity > 0
      );

      // Check stock availability
      for (const material of validMaterials) {
        if (material.quantity > material.stockAvailable) {
          toast({
            title: "Error",
            description: `Insufficient stock for ${material.materialName}. Available: ${material.stockAvailable}`,
            variant: "destructive",
          });
          setIsSaving(false);
          return;
        }
      }

      const payload = {
        ...formData,
        materials_used: validMaterials.map((m) => ({
          material_id: parseInt(m.material_id),
          quantity: m.quantity,
        })),
      };

      const response = await fetch(`${API_URL}/production`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (data.success) {
        toast({
          title: "Success",
          description: `Production job ${data.data.job_number} created successfully`,
        });
        resetForm();
        fetchRecentJobs();
        fetchMaterials(); // Refresh material stock
      } else {
        toast({
          title: "Error",
          description: data.message || "Failed to create production job",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Create production job error:", error);
      toast({
        title: "Error",
        description: "Unable to create production job",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const resetForm = () => {
    setFormData({
      job_date: new Date().toISOString().split("T")[0],
      machine_id: "",
      mold_id: "",
      operator_id: "",
      product_name: "",
      good_qty: 0,
      damage_qty: 0,
      wastage_qty: 0,
      notes: "",
    });
    setMaterialsUsed([
      {
        id: "1",
        material_id: "",
        materialName: "",
        quantity: 0,
        unit: "kg",
        stockAvailable: 0,
      },
    ]);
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
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Top Row */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label>Date *</Label>
                    <Input
                      type="date"
                      value={formData.job_date}
                      onChange={(e) =>
                        setFormData({ ...formData, job_date: e.target.value })
                      }
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Job Number</Label>
                    <Input
                      value="Auto-generated"
                      disabled
                      className="bg-muted font-mono"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Operator</Label>
                    <Select
                      value={formData.operator_id}
                      onValueChange={(value) =>
                        setFormData({ ...formData, operator_id: value })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select operator" />
                      </SelectTrigger>
                      <SelectContent>
                        {operators.map((operator) => (
                          <SelectItem
                            key={operator.id}
                            value={operator.id.toString()}
                          >
                            {operator.name} ({operator.employee_code})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Machine & Mold */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Machine *</Label>
                    <Select
                      value={formData.machine_id}
                      onValueChange={(value) =>
                        setFormData({ ...formData, machine_id: value })
                      }
                      required
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select machine" />
                      </SelectTrigger>
                      <SelectContent>
                        {machines.map((machine) => (
                          <SelectItem
                            key={machine.id}
                            value={machine.id.toString()}
                          >
                            <div className="flex items-center gap-2">
                              <span
                                className={cn(
                                  "w-2 h-2 rounded-full",
                                  machine.status === "running"
                                    ? "bg-success"
                                    : machine.status === "idle"
                                    ? "bg-warning"
                                    : "bg-destructive"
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
                    <Label>Mold *</Label>
                    <Select
                      value={formData.mold_id}
                      onValueChange={(value) =>
                        setFormData({ ...formData, mold_id: value })
                      }
                      required
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select mold" />
                      </SelectTrigger>
                      <SelectContent>
                        {molds.map((mold) => (
                          <SelectItem key={mold.id} value={mold.id.toString()}>
                            {mold.name} ({mold.code})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Product Name */}
                <div className="space-y-2">
                  <Label>Product Name *</Label>
                  <Input
                    placeholder="e.g. Baby Plate Blue"
                    value={formData.product_name}
                    onChange={(e) =>
                      setFormData({ ...formData, product_name: e.target.value })
                    }
                    required
                  />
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
                    {materialsUsed.map((material) => (
                      <div
                        key={material.id}
                        className="flex items-center gap-3 p-3 rounded-lg bg-muted/50"
                      >
                        <div className="flex-1">
                          <Select
                            value={material.material_id}
                            onValueChange={(value) =>
                              updateMaterial(material.id, value)
                            }
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select material" />
                            </SelectTrigger>
                            <SelectContent>
                              {materials.map((m) => (
                                <SelectItem key={m.id} value={m.id.toString()}>
                                  {m.code} - {m.name} (Stock: {m.current_stock}{" "}
                                  {m.unit})
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="w-32">
                          <Input
                            type="number"
                            step="0.01"
                            placeholder="Qty"
                            value={material.quantity || ""}
                            onChange={(e) =>
                              updateMaterialQuantity(
                                material.id,
                                parseFloat(e.target.value) || 0
                              )
                            }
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
                    <Label>Good Quantity *</Label>
                    <Input
                      type="number"
                      placeholder="0"
                      value={formData.good_qty || ""}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          good_qty: parseInt(e.target.value) || 0,
                        })
                      }
                      className="text-lg font-semibold"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Damage Quantity</Label>
                    <Input
                      type="number"
                      placeholder="0"
                      value={formData.damage_qty || ""}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          damage_qty: parseInt(e.target.value) || 0,
                        })
                      }
                      className="text-lg"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Wastage (kg)</Label>
                    <Input
                      type="number"
                      step="0.01"
                      placeholder="0"
                      value={formData.wastage_qty || ""}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          wastage_qty: parseFloat(e.target.value) || 0,
                        })
                      }
                    />
                  </div>
                </div>

                {/* Notes */}
                <div className="space-y-2">
                  <Label>Notes</Label>
                  <Textarea
                    placeholder="Any additional notes about this production run..."
                    value={formData.notes}
                    onChange={(e) =>
                      setFormData({ ...formData, notes: e.target.value })
                    }
                    rows={3}
                  />
                </div>

                {/* Submit */}
                <div className="flex justify-end">
                  <Button size="lg" disabled={isSaving}>
                    {isSaving && (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    )}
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
              {recentJobs.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">
                  No jobs recorded today
                </p>
              ) : (
                recentJobs.map((job) => (
                  <div
                    key={job.id}
                    className="p-4 rounded-lg bg-muted/50 border border-border"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-mono text-sm font-medium text-primary">
                        {job.job_number}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {new Date(job.job_date).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="font-medium mb-1">{job.product_name}</p>
                    <p className="text-sm text-muted-foreground mb-3">
                      {job.machine_name} • {job.mold_name}
                    </p>
                    <div className="flex gap-4 text-sm">
                      <span className="text-success font-medium">
                        ✓ {job.good_qty} good
                      </span>
                      <span className="text-destructive font-medium">
                        ✗ {job.damage_qty} damage
                      </span>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Stock Summary</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {materials.slice(0, 5).map((material) => (
                  <div
                    key={material.id}
                    className="flex items-center justify-between"
                  >
                    <span className="text-sm">{material.name}</span>
                    <span
                      className={cn(
                        "font-medium text-sm",
                        material.current_stock < 50
                          ? "text-destructive"
                          : "text-success"
                      )}
                    >
                      {material.current_stock} {material.unit}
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