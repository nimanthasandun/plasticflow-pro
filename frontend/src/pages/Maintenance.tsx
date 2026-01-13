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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus, Wrench, Clock, IndianRupee } from "lucide-react";

interface MaintenanceRecord {
  id: string;
  machineId: string;
  machineName: string;
  date: string;
  cost: number;
  repairTime: string;
  notes: string;
}

const mockMachines = [
  { id: "1", name: "Injection Machine 1", code: "MCH-001" },
  { id: "2", name: "Injection Machine 2", code: "MCH-002" },
  { id: "3", name: "Blow Molding Machine", code: "MCH-003" },
];

const mockRecords: MaintenanceRecord[] = [
  {
    id: "1",
    machineId: "1",
    machineName: "Injection Machine 1",
    date: "2024-01-05",
    cost: 15000,
    repairTime: "4 hours",
    notes: "Replaced heating element and cleaned injection nozzle",
  },
  {
    id: "2",
    machineId: "2",
    machineName: "Injection Machine 2",
    date: "2024-01-08",
    cost: 8500,
    repairTime: "2 hours",
    notes: "Oil change and hydraulic system check",
  },
  {
    id: "3",
    machineId: "3",
    machineName: "Blow Molding Machine",
    date: "2024-01-13",
    cost: 25000,
    repairTime: "8 hours",
    notes: "Complete overhaul of blowing mechanism. Replaced seals and gaskets.",
  },
  {
    id: "4",
    machineId: "1",
    machineName: "Injection Machine 1",
    date: "2023-12-20",
    cost: 5000,
    repairTime: "1 hour",
    notes: "Routine maintenance and lubrication",
  },
];

export default function Maintenance() {
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [selectedMachine, setSelectedMachine] = useState<string>("all");

  const filteredRecords =
    selectedMachine === "all"
      ? mockRecords
      : mockRecords.filter((r) => r.machineId === selectedMachine);

  const totalCost = filteredRecords.reduce((sum, r) => sum + r.cost, 0);

  return (
    <AppLayout
      title="Machine Maintenance"
      subtitle="Track maintenance history and costs"
    >
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <div className="stat-card">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-xl bg-primary/10">
              <Wrench className="h-6 w-6 text-primary" />
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">
                Total Records
              </p>
              <p className="stat-card-value">{filteredRecords.length}</p>
            </div>
          </div>
        </div>
        <div className="stat-card">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-xl bg-destructive/10">
              <IndianRupee className="h-6 w-6 text-destructive" />
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">
                Total Maintenance Cost
              </p>
              <p className="stat-card-value">Rs. {totalCost.toLocaleString()}</p>
            </div>
          </div>
        </div>
        <div className="stat-card">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-xl bg-warning/10">
              <Clock className="h-6 w-6 text-warning" />
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">
                Last Maintenance
              </p>
              <p className="stat-card-value text-lg">2024-01-13</p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters & Actions */}
      <div className="flex flex-col md:flex-row gap-4 mb-6">
        <Select value={selectedMachine} onValueChange={setSelectedMachine}>
          <SelectTrigger className="w-64">
            <SelectValue placeholder="Filter by machine" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Machines</SelectItem>
            {mockMachines.map((machine) => (
              <SelectItem key={machine.id} value={machine.id}>
                {machine.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="flex-1" />
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Add Maintenance Record
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Add Maintenance Record</DialogTitle>
            </DialogHeader>
            <form className="space-y-4 mt-4">
              <div className="space-y-2">
                <Label>Machine *</Label>
                <Select>
                  <SelectTrigger>
                    <SelectValue placeholder="Select machine" />
                  </SelectTrigger>
                  <SelectContent>
                    {mockMachines.map((machine) => (
                      <SelectItem key={machine.id} value={machine.id}>
                        {machine.name} ({machine.code})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Date</Label>
                  <Input
                    type="date"
                    defaultValue={new Date().toISOString().split("T")[0]}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Maintenance Cost (Rs.)</Label>
                  <Input type="number" placeholder="0" />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Repair Time</Label>
                <Input placeholder="e.g. 4 hours, 2 days" />
              </div>
              <div className="space-y-2">
                <Label>Notes</Label>
                <Textarea placeholder="Describe the maintenance work done..." />
              </div>
              <div className="flex justify-end gap-2 mt-4">
                <Button variant="outline" onClick={() => setIsAddOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">Save Record</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Maintenance Records */}
      <div className="space-y-4">
        {filteredRecords.map((record) => (
          <Card key={record.id}>
            <CardContent className="pt-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-start gap-4">
                  <div className="p-3 rounded-xl bg-muted">
                    <Wrench className="h-5 w-5 text-muted-foreground" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground">
                      {record.machineName}
                    </h3>
                    <p className="text-sm text-muted-foreground mb-2">
                      {record.date} • {record.repairTime}
                    </p>
                    <p className="text-sm">{record.notes}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-bold text-destructive">
                    Rs. {record.cost.toLocaleString()}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Maintenance Cost
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </AppLayout>
  );
}
