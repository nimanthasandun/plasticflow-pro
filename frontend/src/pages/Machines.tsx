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
import { Plus, Edit2, CircleDot, Clock, Wrench, Activity } from "lucide-react";
import { cn } from "@/lib/utils";

interface Machine {
  id: string;
  name: string;
  code: string;
  status: "running" | "idle" | "maintenance";
  currentJob?: string;
  todayProduction: number;
  totalHours: number;
  lastMaintenance: string;
}

const mockMachines: Machine[] = [
  {
    id: "1",
    name: "Injection Machine 1",
    code: "MCH-001",
    status: "running",
    currentJob: "JOB-2024-0145",
    todayProduction: 1250,
    totalHours: 4520,
    lastMaintenance: "2024-01-05",
  },
  {
    id: "2",
    name: "Injection Machine 2",
    code: "MCH-002",
    status: "idle",
    todayProduction: 820,
    totalHours: 3890,
    lastMaintenance: "2024-01-08",
  },
  {
    id: "3",
    name: "Blow Molding Machine",
    code: "MCH-003",
    status: "maintenance",
    todayProduction: 0,
    totalHours: 2150,
    lastMaintenance: "2024-01-13",
  },
];

const statusConfig = {
  running: {
    label: "Running",
    icon: CircleDot,
    className: "status-badge-success",
    dotClass: "bg-success animate-pulse",
  },
  idle: {
    label: "Idle",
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
  const [isAddOpen, setIsAddOpen] = useState(false);

  return (
    <AppLayout title="Machines" subtitle="Manage production machines">
      {/* Action Bar */}
      <div className="flex justify-end mb-6">
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Add Machine
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Add New Machine</DialogTitle>
            </DialogHeader>
            <form className="space-y-4 mt-4">
              <div className="space-y-2">
                <Label>Machine Name *</Label>
                <Input placeholder="e.g. Injection Machine 3" />
              </div>
              <div className="space-y-2">
                <Label>Machine Code *</Label>
                <Input placeholder="e.g. MCH-003" />
              </div>
              <div className="space-y-2">
                <Label>Status</Label>
                <Select defaultValue="idle">
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="running">Running</SelectItem>
                    <SelectItem value="idle">Idle</SelectItem>
                    <SelectItem value="maintenance">Maintenance</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex justify-end gap-2 mt-4">
                <Button variant="outline" onClick={() => setIsAddOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">Save Machine</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Machines Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {mockMachines.map((machine) => {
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
                      machine.status === "running"
                        ? "bg-success/10"
                        : machine.status === "idle"
                        ? "bg-warning/10"
                        : "bg-destructive/10"
                    )}
                  >
                    <Activity
                      className={cn(
                        "h-6 w-6",
                        machine.status === "running"
                          ? "text-success"
                          : machine.status === "idle"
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
                <span className={cn("status-badge", config.className)}>
                  <span className={cn("w-2 h-2 rounded-full mr-1.5", config.dotClass)} />
                  {config.label}
                </span>
              </div>

              <div className="space-y-3 text-sm">
                {machine.currentJob && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Current Job</span>
                    <span className="font-mono font-medium text-primary">
                      {machine.currentJob}
                    </span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Today's Output</span>
                  <span className="font-semibold">
                    {machine.todayProduction.toLocaleString()} units
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Total Hours</span>
                  <span>{machine.totalHours.toLocaleString()} hrs</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Last Maintenance</span>
                  <span>{machine.lastMaintenance}</span>
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-border flex justify-end gap-2">
                <Button variant="ghost" size="sm">
                  <Wrench className="h-4 w-4 mr-2" />
                  Maintenance
                </Button>
                <Button variant="ghost" size="sm">
                  <Edit2 className="h-4 w-4 mr-2" />
                  Edit
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </AppLayout>
  );
}
