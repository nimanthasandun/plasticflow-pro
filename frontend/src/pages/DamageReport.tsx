import { useState, useEffect } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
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
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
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
import { Recycle, Plus, Loader2, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

interface DamageStock {
    product_name: string;
    total_damage_qty: number;
    recycled_qty: number;
    remaining_damage_qty: number;
}

interface RecycleRecord {
    id: number;
    date: string;
    product_name: string;
    damage_qty_kg: number;
    material_id: number;
    material_name: string;
    notes: string;
    created_at: string;
}

const API_URL = "http://localhost:5000/api";

export default function DamageReport() {
    const [damageStock, setDamageStock] = useState<DamageStock[]>([]);
    const [recycleRecords, setRecycleRecords] = useState<RecycleRecord[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const { toast } = useToast();

    // Form state
    const [formData, setFormData] = useState({
        date: new Date().toISOString().split("T")[0],
        damage_qty_units: 0,
        recycled_material_qty_kg: 0,
    });

    useEffect(() => {
        fetchDamageStock();
        fetchRecycleRecords();
    }, []);

    const fetchDamageStock = async () => {
        setIsLoading(true);
        try {
            const token = localStorage.getItem("token");
            const response = await fetch(`${API_URL}/production/damage-stock`, {
                headers: { Authorization: `Bearer ${token}` },
            });
            const data = await response.json();
            if (data.success) {
                setDamageStock(data.data);
            }
        } catch (error) {
            console.error("Fetch damage stock error:", error);
        } finally {
            setIsLoading(false);
        }
    };

    const fetchRecycleRecords = async () => {
        try {
            const token = localStorage.getItem("token");
            const response = await fetch(`${API_URL}/production/recycle-records`, {
                headers: { Authorization: `Bearer ${token}` },
            });
            const data = await response.json();
            if (data.success) {
                setRecycleRecords(data.data);
            }
        } catch (error) {
            console.error("Fetch recycle records error:", error);
        }
    };



    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        // Validate damage quantity doesn't exceed available
        if (formData.damage_qty_units > totalRemaining) {
            toast({
                title: "Validation Error",
                description: `Damage quantity cannot exceed available damage (${totalRemaining} units)`,
                variant: "destructive",
            });
            return;
        }

        setIsSaving(true);

        try {
            const token = localStorage.getItem("token");
            const response = await fetch(`${API_URL}/production/recycle-damage`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify(formData),
            });

            const data = await response.json();

            if (response.ok && data.success) {
                toast({
                    title: "Success",
                    description: `${formData.damage_qty_units} units deducted, ${formData.recycled_material_qty_kg} kg added to raw materials`,
                });
                setIsDialogOpen(false);
                resetForm();
                fetchDamageStock();
                fetchRecycleRecords();
            } else {
                toast({
                    title: "Error",
                    description: data.message || "Failed to record recycle",
                    variant: "destructive",
                });
            }
        } catch (error) {
            console.error("Recycle damage error:", error);
            toast({
                title: "Error",
                description: "Unable to record recycle. Please try again.",
                variant: "destructive",
            });
        } finally {
            setIsSaving(false);
        }
    };

    const resetForm = () => {
        setFormData({
            date: new Date().toISOString().split("T")[0],
            damage_qty_units: 0,
            recycled_material_qty_kg: 0,
        });
    };

    const totalDamageQty = damageStock.reduce(
        (sum, item) => sum + (item.total_damage_qty || 0),
        0
    );
    const totalRecycled = damageStock.reduce(
        (sum, item) => sum + Number(item.recycled_qty || 0),
        0
    );
    const totalRemaining = damageStock.reduce(
        (sum, item) => sum + (item.remaining_damage_qty || 0),
        0
    );

    return (
        <AppLayout
            title="Damage & Recycling Management"
            subtitle="Convert damaged products back to raw materials"
        >
            <div className="space-y-6">
                {/* Summary Cards */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                    <Card>
                        <CardHeader className="pb-3">
                            <CardTitle className="text-sm font-medium text-muted-foreground">
                                Total Damage (Units)
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold text-destructive">
                                {totalDamageQty.toLocaleString()}
                            </div>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="pb-3">
                            <CardTitle className="text-sm font-medium text-muted-foreground">
                                Recycled (kg)
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold text-success">
                                {Number(totalRecycled || 0).toFixed(2)}
                            </div>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="pb-3">
                            <CardTitle className="text-sm font-medium text-muted-foreground">
                                Remaining (Units)
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold text-warning">
                                {totalRemaining.toLocaleString()}
                            </div>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="pb-3">
                            <CardTitle className="text-sm font-medium text-muted-foreground">
                                Recycle Records
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{recycleRecords.length}</div>
                        </CardContent>
                    </Card>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Damage Stock */}
                    <Card>
                        <CardHeader>
                            <div className="flex items-center justify-between">
                                <CardTitle>Damage Stock by Product</CardTitle>
                                <Button onClick={() => setIsDialogOpen(true)}>
                                    <Recycle className="h-4 w-4 mr-2" />
                                    Recycle Damage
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
                                                <TableHead>Product</TableHead>
                                                <TableHead className="text-right">Total Damage</TableHead>
                                                <TableHead className="text-right">Recycled</TableHead>
                                                <TableHead className="text-right">Remaining</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {damageStock.length === 0 ? (
                                                <TableRow>
                                                    <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                                                        No damage stock found
                                                    </TableCell>
                                                </TableRow>
                                            ) : (
                                                damageStock.map((item, index) => (
                                                    <TableRow key={index}>
                                                        <TableCell className="font-medium">
                                                            {item.product_name}
                                                        </TableCell>
                                                        <TableCell className="text-right text-destructive font-semibold">
                                                            {item.total_damage_qty.toLocaleString()}
                                                        </TableCell>
                                                        <TableCell className="text-right text-success">
                                                            {Number(item.recycled_qty || 0).toFixed(2)} kg
                                                        </TableCell>
                                                        <TableCell className="text-right font-semibold">
                                                            {item.remaining_damage_qty.toLocaleString()}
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

                    {/* Recent Recycle Records */}
                    <Card>
                        <CardHeader>
                            <CardTitle>Recent Recycle Records</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-3 max-h-[400px] overflow-y-auto">
                                {recycleRecords.length === 0 ? (
                                    <p className="text-sm text-muted-foreground text-center py-8">
                                        No recycle records yet
                                    </p>
                                ) : (
                                    recycleRecords.slice(0, 10).map((record) => (
                                        <div
                                            key={record.id}
                                            className="p-3 rounded-lg bg-muted/50 border border-border"
                                        >
                                            <div className="flex items-center justify-between mb-1">
                                                <span className="text-sm font-medium text-primary">
                                                    {format(new Date(record.date), "MMM dd, yyyy")}
                                                </span>
                                                <span className="text-sm font-bold text-success">
                                                    {record.damage_qty_kg} kg
                                                </span>
                                            </div>
                                            <p className="text-sm font-medium">{record.product_name}</p>
                                            <p className="text-xs text-muted-foreground">
                                                → {record.material_name}
                                            </p>
                                            {record.notes && (
                                                <p className="text-xs text-muted-foreground italic mt-1">
                                                    {record.notes}
                                                </p>
                                            )}
                                        </div>
                                    ))
                                )}
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>

            {/* Recycle Dialog */}
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <Recycle className="h-5 w-5 text-success" />
                            Recycle Damaged Products
                        </DialogTitle>
                        <DialogDescription>
                            Convert accumulated damage to recycled material stock
                        </DialogDescription>
                    </DialogHeader>

                    {/* Available Damage Info */}
                    <div className="rounded-lg bg-muted/50 border border-border p-3 mb-2">
                        <div className="flex items-center justify-between">
                            <span className="text-sm font-medium text-muted-foreground">
                                Available Damage:
                            </span>
                            <span className="text-lg font-bold text-destructive">
                                {totalRemaining.toLocaleString()} units
                            </span>
                        </div>
                    </div>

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
                            <Label>Damage Quantity (Units) *</Label>
                            <Input
                                type="number"
                                step="1"
                                min="1"
                                max={totalRemaining}
                                placeholder="0"
                                value={formData.damage_qty_units || ""}
                                onChange={(e) =>
                                    setFormData({
                                        ...formData,
                                        damage_qty_units: parseInt(e.target.value) || 0,
                                    })
                                }
                                required
                            />
                            <p className="text-xs text-muted-foreground">
                                Number of damaged units to deduct from damage stock (Max: {totalRemaining.toLocaleString()})
                            </p>
                        </div>

                        <div className="space-y-2">
                            <Label>Recycled Material Quantity (kg) *</Label>
                            <Input
                                type="number"
                                step="0.01"
                                placeholder="0.00"
                                value={formData.recycled_material_qty_kg || ""}
                                onChange={(e) =>
                                    setFormData({
                                        ...formData,
                                        recycled_material_qty_kg: parseFloat(e.target.value) || 0,
                                    })
                                }
                                required
                            />
                            <p className="text-xs text-muted-foreground">
                                Weight of recycled material to add to raw materials
                            </p>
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
                                <Recycle className="h-4 w-4 mr-2" />
                                Recycle to Materials
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}
