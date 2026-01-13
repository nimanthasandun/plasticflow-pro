import { useState } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Plus, Search, Edit2, Hammer, Factory } from "lucide-react";

interface Mold {
  id: string;
  name: string;
  code: string;
  outputProduct: string;
  totalProduced: number;
  notes: string;
}

const mockMolds: Mold[] = [
  {
    id: "1",
    name: "Baby Plate",
    code: "MOLD-BABYPLATE-01",
    outputProduct: "Baby Plate (Various Colors)",
    totalProduced: 45000,
    notes: "4 cavity mold, 25 sec cycle time",
  },
  {
    id: "2",
    name: "Container Lid 500ml",
    code: "MOLD-CONLID500-01",
    outputProduct: "500ml Container Lid",
    totalProduced: 125000,
    notes: "8 cavity mold, 18 sec cycle time",
  },
  {
    id: "3",
    name: "Water Bottle Cap",
    code: "MOLD-BOTCAP-01",
    outputProduct: "28mm Bottle Cap",
    totalProduced: 580000,
    notes: "16 cavity mold, 12 sec cycle time",
  },
  {
    id: "4",
    name: "Storage Box Large",
    code: "MOLD-STORBOX-L-01",
    outputProduct: "Large Storage Box",
    totalProduced: 8500,
    notes: "Single cavity, 45 sec cycle time",
  },
];

export default function Molds() {
  const [searchQuery, setSearchQuery] = useState("");
  const [isAddOpen, setIsAddOpen] = useState(false);

  const filteredMolds = mockMolds.filter(
    (mold) =>
      mold.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      mold.code.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <AppLayout title="Molds" subtitle="Manage production molds">
      {/* Action Bar */}
      <div className="flex flex-col md:flex-row gap-4 mb-6">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search molds..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Add Mold
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Add New Mold</DialogTitle>
            </DialogHeader>
            <form className="space-y-4 mt-4">
              <div className="space-y-2">
                <Label>Mold Name *</Label>
                <Input placeholder="e.g. Baby Plate" />
              </div>
              <div className="space-y-2">
                <Label>Mold Code</Label>
                <Input
                  placeholder="Auto-generated from name"
                  disabled
                  className="bg-muted"
                />
              </div>
              <div className="space-y-2">
                <Label>Output Product Name</Label>
                <Input placeholder="e.g. Baby Plate Red" />
              </div>
              <div className="space-y-2">
                <Label>Notes</Label>
                <Textarea placeholder="Cavity count, cycle time, special instructions..." />
              </div>
              <div className="flex justify-end gap-2 mt-4">
                <Button variant="outline" onClick={() => setIsAddOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">Save Mold</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Molds Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredMolds.map((mold) => (
          <div
            key={mold.id}
            className="stat-card hover:border-primary/30 transition-colors"
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="p-3 rounded-xl bg-primary/10">
                <Hammer className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold text-foreground">{mold.name}</h3>
                <p className="text-xs font-mono text-muted-foreground">
                  {mold.code}
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wide">
                  Output Product
                </p>
                <p className="font-medium">{mold.outputProduct}</p>
              </div>
              <div className="flex items-center gap-2">
                <Factory className="h-4 w-4 text-success" />
                <span className="text-sm">
                  <span className="font-semibold text-foreground">
                    {mold.totalProduced.toLocaleString()}
                  </span>{" "}
                  <span className="text-muted-foreground">units produced</span>
                </span>
              </div>
              {mold.notes && (
                <p className="text-sm text-muted-foreground">{mold.notes}</p>
              )}
            </div>

            <div className="mt-4 pt-4 border-t border-border flex justify-end">
              <Button variant="ghost" size="sm">
                <Edit2 className="h-4 w-4 mr-2" />
                Edit
              </Button>
            </div>
          </div>
        ))}
      </div>
    </AppLayout>
  );
}
