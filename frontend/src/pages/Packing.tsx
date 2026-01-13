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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus, Printer, Package, PackageCheck } from "lucide-react";

interface PackingBatch {
  id: string;
  batchNo: string;
  productName: string;
  packedQty: number;
  packedDate: string;
  packedBy: string;
}

const mockProducts = [
  { id: "1", name: "Baby Plate Red", stock: 450 },
  { id: "2", name: "500ml Container Lid", stock: 820 },
  { id: "3", name: "Blue Bottle Cap", stock: 1200 },
];

const mockBatches: PackingBatch[] = [
  {
    id: "1",
    batchNo: "PACK-2024-0045",
    productName: "Baby Plate Red",
    packedQty: 200,
    packedDate: "2024-01-13",
    packedBy: "John Smith",
  },
  {
    id: "2",
    batchNo: "PACK-2024-0044",
    productName: "500ml Container Lid",
    packedQty: 500,
    packedDate: "2024-01-12",
    packedBy: "Mike Johnson",
  },
  {
    id: "3",
    batchNo: "PACK-2024-0043",
    productName: "Blue Bottle Cap",
    packedQty: 1000,
    packedDate: "2024-01-12",
    packedBy: "Sarah Williams",
  },
];

export default function Packing() {
  const [isAddOpen, setIsAddOpen] = useState(false);

  return (
    <AppLayout
      title="Packing"
      subtitle="Create packing batches for finished products"
    >
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <div className="stat-card">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-xl bg-primary/10">
              <Package className="h-6 w-6 text-primary" />
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">
                Today's Batches
              </p>
              <p className="stat-card-value">3</p>
            </div>
          </div>
        </div>
        <div className="stat-card">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-xl bg-success/10">
              <PackageCheck className="h-6 w-6 text-success" />
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">
                Total Packed Today
              </p>
              <p className="stat-card-value">1,700</p>
            </div>
          </div>
        </div>
        <div className="stat-card">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-xl bg-warning/10">
              <Package className="h-6 w-6 text-warning" />
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">
                Pending for Packing
              </p>
              <p className="stat-card-value">2,470</p>
            </div>
          </div>
        </div>
      </div>

      {/* Add Packing Batch */}
      <div className="flex justify-end mb-6">
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Create Packing Batch
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Create Packing Batch</DialogTitle>
            </DialogHeader>
            <form className="space-y-4 mt-4">
              <div className="space-y-2">
                <Label>Batch Number</Label>
                <Input
                  value="PACK-2024-0046"
                  disabled
                  className="bg-muted font-mono"
                />
              </div>
              <div className="space-y-2">
                <Label>Finished Product *</Label>
                <Select>
                  <SelectTrigger>
                    <SelectValue placeholder="Select product" />
                  </SelectTrigger>
                  <SelectContent>
                    {mockProducts.map((product) => (
                      <SelectItem key={product.id} value={product.id}>
                        {product.name} (Stock: {product.stock})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Packed Quantity</Label>
                  <Input type="number" placeholder="0" />
                </div>
                <div className="space-y-2">
                  <Label>Packed Date</Label>
                  <Input
                    type="date"
                    defaultValue={new Date().toISOString().split("T")[0]}
                  />
                </div>
              </div>

              <div className="border-t pt-4">
                <Label className="text-muted-foreground mb-3 block">
                  Packing Materials Used
                </Label>
                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label className="text-xs">Polythene (pcs)</Label>
                    <Input type="number" placeholder="0" />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs">Tape (m)</Label>
                    <Input type="number" placeholder="0" />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs">Stickers (pcs)</Label>
                    <Input type="number" placeholder="0" />
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 mt-4">
                <Button variant="outline" onClick={() => setIsAddOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">Save Batch</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Packing Batches Table */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Packing Batches</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Batch No</th>
                  <th>Product</th>
                  <th>Packed Qty</th>
                  <th>Date</th>
                  <th>Packed By</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {mockBatches.map((batch) => (
                  <tr key={batch.id}>
                    <td className="font-mono font-medium text-primary">
                      {batch.batchNo}
                    </td>
                    <td className="font-medium">{batch.productName}</td>
                    <td className="font-semibold">{batch.packedQty}</td>
                    <td className="text-muted-foreground">{batch.packedDate}</td>
                    <td className="text-muted-foreground">{batch.packedBy}</td>
                    <td>
                      <Button variant="ghost" size="sm">
                        <Printer className="h-4 w-4 mr-2" />
                        Print
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </AppLayout>
  );
}
