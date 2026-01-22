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
import { Plus, Edit2, CircleDot, Clock, Wrench, Activity, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

interface Machine {
  id: number;
  name: string;
  code: string;
  status: "active" | "inactive" | "maintenance";
  today_production: number;
  total_hours: number;
  last_maintenance: string | null;
}

const API_URL = "http://localhost:5000/api";

const statusConfig = {
  active: {
    label: "Active",
    icon: CircleDot,
    className: "status-badge-success",
    dotClass: "bg-success animate-pulse",
  },
  inactive: {
    label: "Inactive",
    icon: Clock,
    className: "status-badge-warning",
    dotClass: "bg-warning",
  },
  maintenance: {
    label: "Maintenance",
    icon: Wrench,
    className: "status-badge-danger",
    dotClass: "bg-destructive",
  },
};

export default function Machines() {
  const [machines, setMachines] = useState<Machine[]>([]);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [selectedMachine, setSelectedMachine] = useState<Machine | null>(null);
  const { toast } = useToast();

  // Form states
  const [formData, setFormData] = useState({
    name: "",
    status: "inactive" as "active" | "inactive" | "maintenance",
    last_maintenance: "",
  });

  // Fetch machines
  const fetchMachines = async () => {
    setIsLoading(true);
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_URL}/machines`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();
      if (data.success) {
        setMachines(data.data);
      } else {
        toast({
          title: "Error",
          description: data.message || "Failed to fetch machines",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Fetch machines error:", error);
      toast({
        title: "Error",
        description: "Unable to fetch machines",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchMachines();
  }, []);

  // Create machine
  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_URL}/machines`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: formData.name,
          status: formData.status,
        }),
      });

      const data = await response.json();

      if (data.success) {
        toast({
          title: "Success",
          description: `Machine ${data.data.code} created successfully`,
        });
        setIsAddOpen(false);
        resetForm();
        fetchMachines();
      } else {
        toast({
          title: "Error",
          description: data.message || "Failed to create machine",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Create machine error:", error);
      toast({
        title: "Error",
        description: "Unable to create machine",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  // Update machine
  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMachine) return;

    setIsSaving(true);

    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_URL}/machines/${selectedMachine.id}`, {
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
          description: "Machine updated successfully",
        });
        setIsEditOpen(false);
        resetForm();
        fetchMachines();
      } else {
        toast({
          title: "Error",
          description: data.message || "Failed to update machine",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Update machine error:", error);
      toast({
        title: "Error",
        description: "Unable to update machine",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  // Update machine status
  const handleStatusChange = async (machineId: number, newStatus: string) => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_URL}/machines/${machineId}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: newStatus }),
      });

      const data = await response.json();

      if (data.success) {
        toast({
          title: "Success",
          description: "Machine status updated",
        });
        fetchMachines();
      } else {
        toast({
          title: "Error",
          description: data.message || "Failed to update status",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Update status error:", error);
      toast({
        title: "Error",
        description: "Unable to update status",
        variant: "destructive",
      });
    }
  };

  // Reset form
  const resetForm = () => {
    setFormData({
      name: "",
      status: "inactive",
      last_maintenance: "",
    });
    setSelectedMachine(null);
  };

  // Open edit dialog
  const handleEdit = (machine: Machine) => {
    setSelectedMachine(machine);
    setFormData({
      name: machine.name,
      status: machine.status,
      last_maintenance: machine.last_maintenance || "",
    });
    setIsEditOpen(true);
  };

  return (
    <AppLayout title="Machines" subtitle="Manage production machines">
      {/* Action Bar */}
      <div className="flex justify-end mb-6">
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger asChild>
            <Button onClick={resetForm}>
              <Plus className="h-4 w-4 mr-2" />
              Add Machine
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Add New Machine</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4 mt-4">
              <div className="space-y-2">
                <Label>Machine Name *</Label>
                <Input
                  placeholder="e.g. Injection Machine 3"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Machine Code</Label>
                <Input
                  placeholder="Auto-generated (MCH-01, MCH-02...)"
                  disabled
                  className="bg-muted"
                />
                <p className="text-xs text-muted-foreground">
                  Code will be auto-generated sequentially
                </p>
              </div>
              <div className="space-y-2">
                <Label>Status</Label>
                <Select
                  value={formData.status}
                  onValueChange={(value: "active" | "inactive" | "maintenance") =>
                    setFormData({ ...formData, status: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                    <SelectItem value="maintenance">Maintenance</SelectItem>
                  </SelectContent>
                </Select>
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
                  Save Machine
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
            <DialogTitle>Edit Machine</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleUpdate} className="space-y-4 mt-4">
            {selectedMachine && (
              <div className="p-3 rounded-lg bg-muted/50">
                <p className="text-sm font-medium">
                  Code: <span className="font-mono text-primary">{selectedMachine.code}</span>
                </p>
              </div>
            )}
            <div className="space-y-2">
              <Label>Machine Name *</Label>
              <Input
                placeholder="e.g. Injection Machine 3"
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                required
              />
            </div>
            <div className="space-y-2">
              <Label>Status</Label>
              <Select
                value={formData.status}
                onValueChange={(value: "active" | "inactive" | "maintenance") =>
                  setFormData({ ...formData, status: value })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                  <SelectItem value="maintenance">Maintenance</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Last Maintenance Date</Label>
              <Input
                type="date"
                value={formData.last_maintenance}
                onChange={(e) =>
                  setFormData({ ...formData, last_maintenance: e.target.value })
                }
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
                Update Machine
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

      {/* Machines Grid */}
      {!isLoading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {machines.map((machine) => {
            const config = statusConfig[machine.status];
            return (
              <div
                key={machine.id}
                className="stat-card hover:border-primary/30 transition-colors"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div
                      className={cn(
                        "p-3 rounded-xl",
                        machine.status === "active"
                          ? "bg-success/10"
                          : machine.status === "inactive"
                            ? "bg-warning/10"
                            : "bg-destructive/10"
                      )}
                    >
                      <Activity
                        className={cn(
                          "h-6 w-6",
                          machine.status === "active"
                            ? "text-success"
                            : machine.status === "inactive"
                              ? "text-warning"
                              : "text-destructive"
                        )}
                      />
                    </div>
                    <div>
                      <h3 className="font-semibold text-foreground">
                        {machine.name}
                      </h3>
                      <p className="text-xs font-mono text-muted-foreground">
                        {machine.code}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mb-4">
                  <Select
                    value={machine.status}
                    onValueChange={(value) => handleStatusChange(machine.id, value)}
                  >
                    <SelectTrigger className="w-full">
                      <span className={cn("status-badge", config.className)}>
                        <span className={cn("w-2 h-2 rounded-full mr-1.5", config.dotClass)} />
                        {config.label}
                      </span>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">
                        <span className="flex items-center gap-2">
                          <CircleDot className="h-4 w-4 text-success" />
                          Active
                        </span>
                      </SelectItem>
                      <SelectItem value="inactive">
                        <span className="flex items-center gap-2">
                          <Clock className="h-4 w-4 text-warning" />
                          Inactive
                        </span>
                      </SelectItem>
                      <SelectItem value="maintenance">
                        <span className="flex items-center gap-2">
                          <Wrench className="h-4 w-4 text-destructive" />
                          Maintenance
                        </span>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Today's Output</span>
                    <span className="font-semibold">
                      {(machine.today_production || 0).toLocaleString()} units
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Total Hours</span>
                    <span>{(machine.total_hours || 0).toLocaleString()} hrs</span>
                  </div>
                  {machine.last_maintenance && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Last Maintenance</span>
                      <span>{new Date(machine.last_maintenance).toLocaleDateString('en-GB')}</span>
                    </div>
                  )}
                </div>

                <div className="mt-4 pt-4 border-t border-border flex justify-end">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleEdit(machine)}
                  >
                    <Edit2 className="h-4 w-4 mr-2" />
                    Edit
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Empty State */}
      {!isLoading && machines.length === 0 && (
        <div className="text-center py-12">
          <p className="text-muted-foreground">No machines found</p>
          <p className="text-sm text-muted-foreground mt-2">
            Click "Add Machine" to create your first machine
          </p>
        </div>
      )}
    </AppLayout>
  );
}