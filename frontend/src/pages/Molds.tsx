import { useState, useEffect } from "react";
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
import { Plus, Search, Edit2, Hammer, Factory, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface Mold {
  id: number;
  name: string;
  code: string;
  total_produced: number;
  notes: string | null;
}

const API_URL = "http://localhost:5000/api";

export default function Molds() {
  const [molds, setMolds] = useState<Mold[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [selectedMold, setSelectedMold] = useState<Mold | null>(null);
  const { toast } = useToast();

  // Form states
  const [formData, setFormData] = useState({
    name: "",
    notes: "",
  });

  // Fetch molds
  const fetchMolds = async () => {
    setIsLoading(true);
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_URL}/molds`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();
      if (data.success) {
        setMolds(data.data);
      } else {
        toast({
          title: "Error",
          description: data.message || "Failed to fetch molds",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Fetch molds error:", error);
      toast({
        title: "Error",
        description: "Unable to fetch molds",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchMolds();
  }, []);

  // Create mold
  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_URL}/molds`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (data.success) {
        toast({
          title: "Success",
          description: `Mold ${data.data.code} created successfully`,
        });
        setIsAddOpen(false);
        resetForm();
        fetchMolds();
      } else {
        toast({
          title: "Error",
          description: data.message || "Failed to create mold",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Create mold error:", error);
      toast({
        title: "Error",
        description: "Unable to create mold",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  // Update mold
  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMold) return;

    setIsSaving(true);

    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_URL}/molds/${selectedMold.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (data.success) {
        toast({
          title: "Success",
          description: "Mold updated successfully",
        });
        setIsEditOpen(false);
        resetForm();
        fetchMolds();
      } else {
        toast({
          title: "Error",
          description: data.message || "Failed to update mold",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Update mold error:", error);
      toast({
        title: "Error",
        description: "Unable to update mold",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  // Reset form
  const resetForm = () => {
    setFormData({
      name: "",
      notes: "",
    });
    setSelectedMold(null);
  };

  // Open edit dialog
  const handleEdit = (mold: Mold) => {
    setSelectedMold(mold);
    setFormData({
      name: mold.name,
      notes: mold.notes || "",
    });
    setIsEditOpen(true);
  };

  // Filter molds
  const filteredMolds = molds.filter(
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
            <Button onClick={resetForm}>
              <Plus className="h-4 w-4 mr-2" />
              Add Mold
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Add New Mold</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4 mt-4">
              <div className="space-y-2">
                <Label>Mold Name *</Label>
                <Input
                  placeholder="e.g. Baby Plate"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Mold Code</Label>
                <Input
                  placeholder="Auto-generated (MOLD-01, MOLD-02...)"
                  disabled
                  className="bg-muted"
                />
                <p className="text-xs text-muted-foreground">
                  Code will be auto-generated sequentially
                </p>
              </div>
              <div className="space-y-2">
                <Label>Notes (Optional)</Label>
                <Textarea
                  placeholder="Cavity count, cycle time, special instructions..."
                  value={formData.notes}
                  onChange={(e) =>
                    setFormData({ ...formData, notes: e.target.value })
                  }
                  rows={3}
                />
              </div>
              <div className="flex justify-end gap-2 mt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsAddOpen(false)}
                  disabled={isSaving}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isSaving}>
                  {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Save Mold
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Edit Dialog */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Mold</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleUpdate} className="space-y-4 mt-4">
            {selectedMold && (
              <div className="p-3 rounded-lg bg-muted/50">
                <p className="text-sm font-medium">
                  Code: <span className="font-mono text-primary">{selectedMold.code}</span>
                </p>
              </div>
            )}
            <div className="space-y-2">
              <Label>Mold Name *</Label>
              <Input
                placeholder="e.g. Baby Plate"
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                required
              />
            </div>
            <div className="space-y-2">
              <Label>Notes (Optional)</Label>
              <Textarea
                placeholder="Cavity count, cycle time, special instructions..."
                value={formData.notes}
                onChange={(e) =>
                  setFormData({ ...formData, notes: e.target.value })
                }
                rows={3}
              />
            </div>
            <div className="flex justify-end gap-2 mt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsEditOpen(false)}
                disabled={isSaving}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSaving}>
                {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Update Mold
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

      {/* Molds Grid */}
      {!isLoading && (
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
                <div className="flex items-center gap-2">
                  <Factory className="h-4 w-4 text-success" />
                  <span className="text-sm">
                    <span className="font-semibold text-foreground">
                      {(mold.total_produced || 0).toLocaleString()}
                    </span>{" "}
                    <span className="text-muted-foreground">units produced</span>
                  </span>
                </div>
                {mold.notes && (
                  <p className="text-sm text-muted-foreground">{mold.notes}</p>
                )}
              </div>

              <div className="mt-4 pt-4 border-t border-border flex justify-end">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleEdit(mold)}
                >
                  <Edit2 className="h-4 w-4 mr-2" />
                  Edit
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Empty State */}
      {!isLoading && filteredMolds.length === 0 && (
        <div className="text-center py-12">
          <p className="text-muted-foreground">No molds found</p>
          <p className="text-sm text-muted-foreground mt-2">
            Click "Add Mold" to create your first mold
          </p>
        </div>
      )}
    </AppLayout>
  );
}