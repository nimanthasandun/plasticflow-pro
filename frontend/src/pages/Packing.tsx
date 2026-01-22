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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Plus, Loader2, PackageCheck, Calendar, DollarSign } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

interface PackingMaterial {
  id: number;
  code: string;
  name: string;
  unit: string;
  current_stock: number;
  reorder_level: number;
}

interface PackingCost {
  id: number;
  date: string;
  cost_amount: number;
  material_id: number;
  material_name: string;
  material_code: string;
  material_unit: string;
  notes: string;
  created_by_name: string;
  created_at: string;
}

const API_URL = "http://localhost:5000/api";

export default function Packing() {
  const [materials, setMaterials] = useState<PackingMaterial[]>([]);
  const [packingCosts, setPackingCosts] = useState<PackingCost[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();

  // Form state
  const [formData, setFormData] = useState({
    date: new Date().toISOString().split("T")[0],
    cost_amount: 0,
    material_id: "",
    notes: "",
  });

  useEffect(() => {
    fetchPackingMaterials();
    fetchPackingCosts();
  }, []);

  const fetchPackingMaterials = async () => {
    setIsLoading(true);
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_URL}/packing/materials`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (data.success) {
        setMaterials(data.data);
      }
    } catch (error) {
      console.error("Fetch packing materials error:", error);
      toast({
        title: "Error",
        description: "Unable to fetch packing materials",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const fetchPackingCosts = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_URL}/packing/costs`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (data.success) {
        setPackingCosts(data.data);
      }
    } catch (error) {
      console.error("Fetch packing costs error:", error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    if (!formData.material_id || formData.cost_amount <= 0) {
      toast({
        title: "Validation Error",
        description: "Please select a material and enter a valid cost amount",
        variant: "destructive",
      });
      setIsSaving(false);
      return;
    }

    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_URL}/packing/costs`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          date: formData.date,
          cost_amount: formData.cost_amount,
          material_id: parseInt(formData.material_id),
          notes: formData.notes,
        }),
      });

      const data = await response.json();

      if (data.success) {
        toast({
          title: "Success",
          description: "Packing cost recorded successfully",
        });
        setIsDialogOpen(false);
        resetForm();
        fetchPackingMaterials(); // Refresh to show updated stock
        fetchPackingCosts();
      } else {
        toast({
          title: "Error",
          description: data.message || "Failed to record packing cost",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Create packing cost error:", error);
      toast({
        title: "Error",
        description: "Unable to record packing cost",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const resetForm = () => {
    setFormData({
      date: new Date().toISOString().split("T")[0],
      cost_amount: 0,
      material_id: "",
      notes: "",
    });
  };

  const totalCostsToday = packingCosts.filter(
    (cost) => cost.date === new Date().toISOString().split("T")[0]
  ).length;

  const totalCostAmountToday = packingCosts
    .filter((cost) => cost.date === new Date().toISOString().split("T")[0])
    .reduce((sum, cost) => sum + parseFloat(cost.cost_amount.toString()), 0);

  const selectedMaterial = materials.find(
    (m) => m.id === parseInt(formData.material_id)
  );

  return (
    <AppLayout
      title="Packing Materials & Costs"
      subtitle="Track packing materials and daily costs"
    >
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Packing Materials
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{materials.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Today's Records
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-primary">{totalCostsToday}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Today's Total Cost
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-success">
              {totalCostAmountToday.toFixed(2)}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Packing Materials */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Packing Materials Stock</CardTitle>
              <Button onClick={() => setIsDialogOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Record Daily Cost
              </Button>
            </div>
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
                      <TableHead>Code</TableHead>
                      <TableHead>Material</TableHead>
                      <TableHead className="text-right">Stock</TableHead>
                      <TableHead>Unit</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {materials.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                          No packing materials found
                        </TableCell>
                      </TableRow>
                    ) : (
                      materials.map((material) => (
                        <TableRow key={material.id}>
                          <TableCell className="font-mono font-medium text-primary">
                            {material.code}
                          </TableCell>
                          <TableCell className="font-medium">{material.name}</TableCell>
                          <TableCell className="text-right font-bold text-lg">
                            {material.current_stock}
                          </TableCell>
                          <TableCell className="text-muted-foreground">{material.unit}</TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Packing Costs */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Cost Records</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 max-h-[400px] overflow-y-auto">
              {packingCosts.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">
                  No cost records yet
                </p>
              ) : (
                packingCosts.slice(0, 10).map((cost) => (
                  <div
                    key={cost.id}
                    className="p-3 rounded-lg bg-muted/50 border border-border"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium text-primary">
                        {format(new Date(cost.date), "MMM dd, yyyy")}
                      </span>
                      <span className="text-lg font-bold text-success">
                        {parseFloat(cost.cost_amount.toString()).toFixed(2)}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {cost.material_name} ({cost.material_code})
                    </p>
                    {cost.notes && (
                      <p className="text-xs text-muted-foreground italic mt-2">
                        {cost.notes}
                      </p>
                    )}
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Record Daily Cost Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-primary" />
              Record Daily Packing Cost
            </DialogTitle>
            <DialogDescription>
              Enter the packing cost for the selected date
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label>Date *</Label>
              <Input
                type="date"
                value={formData.date}
                onChange={(e) =>
                  setFormData({ ...formData, date: e.target.value })
                }
                required
              />
            </div>

            <div className="space-y-2">
              <Label>Packing Material *</Label>
              <Select
                value={formData.material_id}
                onValueChange={(value) =>
                  setFormData({ ...formData, material_id: value })
                }
                required
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select material" />
                </SelectTrigger>
                <SelectContent>
                  {materials.map((material) => (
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
              <Label>Cost Amount *</Label>
              <div className="relative">
                <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={formData.cost_amount || ""}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      cost_amount: parseFloat(e.target.value) || 0,
                    })
                  }
                  className="pl-10"
                  required
                  max={selectedMaterial?.current_stock}
                />
              </div>
              {selectedMaterial && (
                <p className="text-xs text-muted-foreground">
                  Available stock: {selectedMaterial.current_stock} {selectedMaterial.unit}
                </p>
              )}
              <p className="text-xs text-muted-foreground">
                This amount will be deducted from the selected material's stock
              </p>
            </div>

            <div className="space-y-2">
              <Label>Notes</Label>
              <Textarea
                placeholder="e.g., Daily packing operations..."
                value={formData.notes}
                onChange={(e) =>
                  setFormData({ ...formData, notes: e.target.value })
                }
                rows={3}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSaving}>
                {isSaving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                <PackageCheck className="h-4 w-4 mr-2" />
                Record Cost
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
