import { useState, useEffect } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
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
import {
  Plus,
  Loader2,
  Wrench,
  AlertCircle,
  CheckCircle2,
  Clock,
  CalendarClock,
  Search,
  Filter,
  DollarSign,
  ClipboardList,
  Edit2,
  CheckCheck,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { api } from "@/lib/api";

interface Machine {
  id: number;
  name: string;
  code: string;
}

interface MaintenanceRecord {
  id: number;
  machine_id: number;
  machine_name: string;
  machine_code: string;
  maintenance_date: string;
  maintenance_type: string;
  description: string;
  cost: number;
  performed_by: string;
  next_maintenance_date: string | null;
  status: string;
  notes: string | null;
  created_by_name: string | null;
}

const TYPE_CONFIG: Record<string, { label: string; className: string }> = {
  routine: { label: "Routine", className: "text-blue-600 border-blue-200 bg-blue-50" },
  repair: { label: "Repair", className: "text-orange-600 border-orange-200 bg-orange-50" },
  emergency: { label: "Emergency", className: "text-red-600 border-red-200 bg-red-50" },
};

const STATUS_CONFIG: Record<string, { label: string; className: string; icon: React.ReactNode }> = {
  completed: { label: "Completed", className: "status-badge-success", icon: <CheckCircle2 className="h-3 w-3" /> },
  pending: { label: "Pending", className: "status-badge-warning", icon: <Clock className="h-3 w-3" /> },
  in_progress: { label: "In Progress", className: "status-badge-info", icon: <Wrench className="h-3 w-3" /> },
};

import { api as apiClient } from "@/lib/api";

export default function Maintenance() {
  const [machines, setMachines] = useState<Machine[]>([]);
  const [records, setRecords] = useState<MaintenanceRecord[]>([]);
  const [stats, setStats] = useState({
    totalRecords: 0,
    totalCost: 0,
    pendingMaintenance: 0,
    upcomingMaintenance: 0,
  });

  const [isLoading, setIsLoading] = useState(false);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState<MaintenanceRecord | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [filterMachine, setFilterMachine] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterType, setFilterType] = useState("all");

  const { toast } = useToast();

  const emptyForm = () => ({
    machine_id: "",
    maintenance_date: new Date().toISOString().split("T")[0],
    maintenance_type: "routine",
    description: "Maintenance",
    cost: 0,
    performed_by: "",
    next_maintenance_date: "",
    status: "completed",
    notes: "",
  });

  const [formData, setFormData] = useState(emptyForm());

  useEffect(() => {
    fetchMachines();
    fetchRecords();
    fetchStats();
  }, []);

  const fetchMachines = async () => {
    try {
      const data = await api.get("/machines");
      if (data.success) setMachines(data.data);
    } catch (e) { console.error("Fetch machines:", e); }
  };

  const fetchRecords = async () => {
    setIsLoading(true);
    try {
      const data = await api.get("/maintenance");
      if (data.success) setRecords(data.data);
    } catch (e) { console.error("Fetch records:", e); }
    finally { setIsLoading(false); }
  };

  const fetchStats = async () => {
    try {
      const data = await api.get("/maintenance/stats");
      if (data.success) setStats(data.data);
    } catch (e) { console.error("Fetch stats:", e); }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.machine_id) {
      toast({ title: "Validation Error", description: "Please select a machine", variant: "destructive" });
      return;
    }
    setIsSaving(true);
    try {
      const data = await api.post("/maintenance", {
        ...formData,
        machine_id: parseInt(formData.machine_id),
        description: formData.notes || "Maintenance",
      });
      if (data.success) {
        toast({ title: "Success", description: "Maintenance record created" });
        setIsAddOpen(false);
        setFormData(emptyForm());
        fetchRecords();
        fetchStats();
      } else {
        toast({ title: "Error", description: data.message || "Failed to create", variant: "destructive" });
      }
    } catch (e) {
      toast({ title: "Error", description: "Unable to create record", variant: "destructive" });
    } finally { setIsSaving(false); }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRecord) return;
    setIsSaving(true);
    try {
      const data = await api.put(`/maintenance/${selectedRecord.id}`, formData);
      if (data.success) {
        toast({ title: "Success", description: "Record updated" });
        setIsEditOpen(false);
        setSelectedRecord(null);
        fetchRecords();
        fetchStats();
      } else {
        toast({ title: "Error", description: data.message || "Failed to update", variant: "destructive" });
      }
    } catch (e) {
      toast({ title: "Error", description: "Unable to update record", variant: "destructive" });
    } finally { setIsSaving(false); }
  };

  const markComplete = async (record: MaintenanceRecord) => {
    try {
      const data = await api.put(`/maintenance/${record.id}`, { status: "completed" });
      if (data.success) {
        toast({ title: "Marked Complete", description: `${record.machine_name} maintenance completed` });
        fetchRecords();
        fetchStats();
      }
    } catch (e) {
      toast({ title: "Error", description: "Unable to update status", variant: "destructive" });
    }
  };

  const openEdit = (record: MaintenanceRecord) => {
    setSelectedRecord(record);
    setFormData({
      machine_id: record.machine_id.toString(),
      maintenance_date: record.maintenance_date?.slice(0, 10) || "",
      maintenance_type: record.maintenance_type,
      description: record.description,
      cost: record.cost,
      performed_by: record.performed_by || "",
      next_maintenance_date: record.next_maintenance_date?.slice(0, 10) || "",
      status: record.status,
      notes: record.notes || "",
    });
    setIsEditOpen(true);
  };

  const isDueSoon = (dateStr: string | null) => {
    if (!dateStr) return false;
    const due = new Date(dateStr);
    const today = new Date();
    const diff = (due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24);
    return diff >= 0 && diff <= 7;
  };

  const isOverdue = (dateStr: string | null) => {
    if (!dateStr) return false;
    return new Date(dateStr) < new Date();
  };

  const filteredRecords = records.filter(r => {
    const matchSearch =
      r.machine_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (r.performed_by || "").toLowerCase().includes(searchQuery.toLowerCase());
    const matchMachine = filterMachine === "all" || r.machine_id.toString() === filterMachine;
    const matchStatus = filterStatus === "all" || r.status === filterStatus;
    const matchType = filterType === "all" || r.maintenance_type === filterType;
    return matchSearch && matchMachine && matchStatus && matchType;
  });

  const fmt = (n: number | string) =>
    `Rs. ${parseFloat(n?.toString() || "0").toLocaleString("en-LK", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  const MaintenanceForm = ({ onSubmit, submitLabel }: { onSubmit: (e: React.FormEvent) => void; submitLabel: string }) => (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label>Machine *</Label>
        <Select value={formData.machine_id} onValueChange={v => setFormData({ ...formData, machine_id: v })}>
          <SelectTrigger><SelectValue placeholder="Select machine" /></SelectTrigger>
          <SelectContent>
            {machines.map(m => (
              <SelectItem key={m.id} value={m.id.toString()}>{m.name} <span className="text-muted-foreground">({m.code})</span></SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label>Maintenance Date *</Label>
        <Input type="date" value={formData.maintenance_date}
          onChange={e => setFormData({ ...formData, maintenance_date: e.target.value })} required />
      </div>

      <div className="space-y-2">
        <Label>Cost (Rs.)</Label>
        <Input
          type="number"
          step="0.01"
          min="0"
          placeholder="0.00"
          value={formData.cost || ""}
          onChange={e => setFormData({ ...formData, cost: parseFloat(e.target.value) || 0 })}
          onWheel={e => e.currentTarget.blur()}
          onFocus={e => e.currentTarget.select()}
        />
      </div>

      <div className="space-y-2">
        <Label>Notes</Label>
        <Textarea placeholder="Additional notes..." value={formData.notes}
          onChange={e => setFormData({ ...formData, notes: e.target.value })} rows={3} />
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={() => { setIsAddOpen(false); setIsEditOpen(false); }}>Cancel</Button>
        <Button type="submit" disabled={isSaving}>
          {isSaving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
          <Wrench className="h-4 w-4 mr-2" />
          {submitLabel}
        </Button>
      </DialogFooter>
    </form>
  );


  return (
    <AppLayout title="Machine Maintenance" subtitle="Track maintenance history, schedule upcoming work, and manage machine uptime">

      {/* ── Summary Cards ───────────────────────────────────────────── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <ClipboardList className="h-4 w-4 text-primary" /> Total Records
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalRecords}</div>
            <p className="text-xs text-muted-foreground mt-1">All maintenance events</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <DollarSign className="h-4 w-4 text-destructive" /> Total Cost
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">{fmt(stats.totalCost)}</div>
            <p className="text-xs text-muted-foreground mt-1">Cumulative spend</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-amber-500" /> Pending
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-500">{stats.pendingMaintenance}</div>
            <p className="text-xs text-muted-foreground mt-1">Awaiting completion</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-blue-500" /> Upcoming
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-500">{stats.upcomingMaintenance}</div>
            <p className="text-xs text-muted-foreground mt-1">Scheduled ahead</p>
          </CardContent>
        </Card>
      </div>

      {/* ── Filters + Add Button ─────────────────────────────────────── */}
      <div className="flex flex-col md:flex-row gap-3 mb-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search machine, description, technician..." value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)} className="pl-10" />
        </div>

        <Select value={filterMachine} onValueChange={setFilterMachine}>
          <SelectTrigger className="w-44">
            <Filter className="h-4 w-4 mr-2 text-muted-foreground" />
            <SelectValue placeholder="All Machines" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Machines</SelectItem>
            {machines.map(m => <SelectItem key={m.id} value={m.id.toString()}>{m.name}</SelectItem>)}
          </SelectContent>
        </Select>

        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-40"><SelectValue placeholder="All Statuses" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="in_progress">In Progress</SelectItem>
          </SelectContent>
        </Select>

        <Select value={filterType} onValueChange={setFilterType}>
          <SelectTrigger className="w-40"><SelectValue placeholder="All Types" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            <SelectItem value="routine">Routine</SelectItem>
            <SelectItem value="repair">Repair</SelectItem>
            <SelectItem value="emergency">Emergency</SelectItem>
          </SelectContent>
        </Select>

        <Button onClick={() => { setFormData(emptyForm()); setIsAddOpen(true); }} className="ml-auto">
          <Plus className="h-4 w-4 mr-2" /> Record Maintenance
        </Button>
      </div>

      {/* ── Records Table ────────────────────────────────────────────── */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Wrench className="h-4 w-4" /> Maintenance History
            <span className="text-sm font-normal text-muted-foreground ml-1">({filteredRecords.length} records)</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
          ) : filteredRecords.length === 0 ? (
            <div className="text-center py-14 text-muted-foreground">
              <Wrench className="h-10 w-10 mx-auto mb-3 opacity-40" />
              <p>No maintenance records found</p>
              <p className="text-xs mt-1">Use the button above to record a new maintenance event.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/40">
                    <TableHead>Date</TableHead>
                    <TableHead>Machine</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Performed By</TableHead>
                    <TableHead className="text-right">Cost</TableHead>
                    <TableHead>Next Due</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-center">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredRecords.map(record => {
                    const overdue = isOverdue(record.next_maintenance_date) && record.next_maintenance_date;
                    const dueSoon = isDueSoon(record.next_maintenance_date);
                    const statusCfg = STATUS_CONFIG[record.status] || STATUS_CONFIG.pending;
                    const typeCfg = TYPE_CONFIG[record.maintenance_type] || { label: record.maintenance_type, className: "" };

                    return (
                      <TableRow key={record.id}
                        className={cn(
                          record.status === "pending" && "bg-amber-50/30",
                          record.maintenance_type === "emergency" && "bg-red-50/20"
                        )}>
                        <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                          {new Date(record.maintenance_date).toLocaleDateString("en-GB")}
                        </TableCell>
                        <TableCell>
                          <div className="font-medium">{record.machine_name}</div>
                          <div className="text-xs text-muted-foreground font-mono">{record.machine_code}</div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className={cn("text-xs", typeCfg.className)}>
                            {typeCfg.label}
                          </Badge>
                        </TableCell>
                        <TableCell className="max-w-xs">
                          <p className="truncate text-sm">{record.description}</p>
                          {record.notes && <p className="text-xs text-muted-foreground truncate">{record.notes}</p>}
                        </TableCell>
                        <TableCell className="text-sm">{record.performed_by || <span className="text-muted-foreground italic">—</span>}</TableCell>
                        <TableCell className="text-right font-mono text-sm">
                          {record.cost > 0 ? fmt(record.cost) : <span className="text-muted-foreground">—</span>}
                        </TableCell>
                        <TableCell>
                          {record.next_maintenance_date ? (
                            <div className={cn(
                              "text-xs font-medium flex items-center gap-1",
                              overdue ? "text-red-600" : dueSoon ? "text-amber-600" : "text-muted-foreground"
                            )}>
                              {overdue && <AlertCircle className="h-3 w-3" />}
                              {dueSoon && !overdue && <CalendarClock className="h-3 w-3" />}
                              {new Date(record.next_maintenance_date).toLocaleDateString("en-GB")}
                              {overdue && <span className="ml-1">(Overdue)</span>}
                              {dueSoon && !overdue && <span className="ml-1">(Soon)</span>}
                            </div>
                          ) : (
                            <span className="text-xs text-muted-foreground italic">Not scheduled</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <span className={cn("status-badge flex items-center gap-1 w-fit", statusCfg.className)}>
                            {statusCfg.icon}
                            {statusCfg.label}
                          </span>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center justify-center gap-1">
                            <Button size="sm" variant="ghost" onClick={() => openEdit(record)}>
                              <Edit2 className="h-3.5 w-3.5" />
                            </Button>
                            {record.status !== "completed" && (
                              <Button size="sm" variant="ghost" className="text-green-600 hover:text-green-700 hover:bg-green-50"
                                onClick={() => markComplete(record)}>
                                <CheckCheck className="h-3.5 w-3.5" />
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* ── Add Dialog ───────────────────────────────────────────────── */}
      <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Wrench className="h-5 w-5" /> Record Maintenance
            </DialogTitle>
            <DialogDescription>Log a new maintenance event for a machine</DialogDescription>
          </DialogHeader>
          <MaintenanceForm onSubmit={handleCreate} submitLabel="Record Maintenance" />
        </DialogContent>
      </Dialog>

      {/* ── Edit Dialog ──────────────────────────────────────────────── */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Edit2 className="h-5 w-5" /> Edit Maintenance Record
            </DialogTitle>
            <DialogDescription>
              {selectedRecord?.machine_name} — {new Date(selectedRecord?.maintenance_date || "").toLocaleDateString("en-GB")}
            </DialogDescription>
          </DialogHeader>
          <MaintenanceForm onSubmit={handleUpdate} submitLabel="Save Changes" />
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
