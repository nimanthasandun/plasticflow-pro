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
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Calendar } from "@/components/ui/calendar";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
import { CalendarIcon, Search, Eye, Trash2, Filter } from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

interface Material {
    material_id: number;
    code: string;
    name: string;
    quantity: number;
    unit: string;
}

interface ProductionJob {
    id: number;
    job_number: string;
    job_date: string;
    machine_name: string;
    machine_code: string;
    mold_name: string;
    operator_name: string;
    product_name: string;
    good_qty: number;
    damage_qty: number;
    wastage_qty: number;
    notes: string;
    created_at: string;
}

interface JobDetails extends ProductionJob {
    materials: Material[];
}

const API_URL = "http://localhost:5000/api";

export default function ProductionJobs() {
    const [jobs, setJobs] = useState<ProductionJob[]>([]);
    const [filteredJobs, setFilteredJobs] = useState<ProductionJob[]>([]);
    const [selectedJob, setSelectedJob] = useState<JobDetails | null>(null);
    const [isDetailsOpen, setIsDetailsOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const { toast } = useToast();

    // Filters
    const [searchTerm, setSearchTerm] = useState("");
    const [startDate, setStartDate] = useState<Date | undefined>(undefined);
    const [endDate, setEndDate] = useState<Date | undefined>(undefined);
    const [filterMachine, setFilterMachine] = useState("all");
    const [machines, setMachines] = useState<{ id: number; name: string }[]>([]);

    useEffect(() => {
        fetchJobs();
        fetchMachines();
    }, []);

    useEffect(() => {
        applyFilters();
    }, [jobs, searchTerm, startDate, endDate, filterMachine]);

    const fetchJobs = async () => {
        setIsLoading(true);
        try {
            const token = localStorage.getItem("token");
            const response = await fetch(`${API_URL}/production`, {
                headers: { Authorization: `Bearer ${token}` },
            });
            const data = await response.json();
            if (data.success) {
                setJobs(data.data);
            }
        } catch (error) {
            console.error("Fetch jobs error:", error);
            toast({
                title: "Error",
                description: "Failed to fetch production jobs",
                variant: "destructive",
            });
        } finally {
            setIsLoading(false);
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

    const fetchJobDetails = async (jobId: number) => {
        try {
            const token = localStorage.getItem("token");
            const response = await fetch(`${API_URL}/production/${jobId}`, {
                headers: { Authorization: `Bearer ${token}` },
            });
            const data = await response.json();
            if (data.success) {
                setSelectedJob(data.data);
                setIsDetailsOpen(true);
            }
        } catch (error) {
            console.error("Fetch job details error:", error);
            toast({
                title: "Error",
                description: "Failed to fetch job details",
                variant: "destructive",
            });
        }
    };

    const handleDeleteJob = async (jobId: number) => {
        if (!confirm("Are you sure you want to delete this job?")) return;

        try {
            const token = localStorage.getItem("token");
            const response = await fetch(`${API_URL}/production/${jobId}`, {
                method: "DELETE",
                headers: { Authorization: `Bearer ${token}` },
            });
            const data = await response.json();
            if (data.success) {
                toast({
                    title: "Success",
                    description: "Production job deleted successfully",
                });
                fetchJobs();
            }
        } catch (error) {
            console.error("Delete job error:", error);
            toast({
                title: "Error",
                description: "Failed to delete job",
                variant: "destructive",
            });
        }
    };

    const applyFilters = () => {
        let filtered = [...jobs];

        // Search filter
        if (searchTerm) {
            filtered = filtered.filter(
                (job) =>
                    job.job_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
                    job.product_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                    job.machine_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                    job.operator_name?.toLowerCase().includes(searchTerm.toLowerCase())
            );
        }

        // Date range filter
        if (startDate) {
            filtered = filtered.filter(
                (job) => new Date(job.job_date) >= startDate
            );
        }
        if (endDate) {
            filtered = filtered.filter(
                (job) => new Date(job.job_date) <= endDate
            );
        }

        // Machine filter
        if (filterMachine !== "all") {
            filtered = filtered.filter(
                (job) => job.machine_name === filterMachine
            );
        }

        setFilteredJobs(filtered);
    };

    const clearFilters = () => {
        setSearchTerm("");
        setStartDate(undefined);
        setEndDate(undefined);
        setFilterMachine("all");
    };

    const totalGoodQty = filteredJobs.reduce((sum, job) => sum + (Number(job.good_qty) || 0), 0);
    const totalDamageQty = filteredJobs.reduce((sum, job) => sum + (Number(job.damage_qty) || 0), 0);
    const totalWastage = filteredJobs.reduce((sum, job) => sum + (Number(job.wastage_qty) || 0), 0);

    return (
        <AppLayout
            title="Production Jobs History"
            subtitle="View and manage all production jobs"
        >
            <div className="space-y-6">
                {/* Summary Cards */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <Card>
                        <CardHeader className="pb-3">
                            <CardTitle className="text-sm font-medium text-muted-foreground">
                                Total Jobs
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{filteredJobs.length}</div>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="pb-3">
                            <CardTitle className="text-sm font-medium text-muted-foreground">
                                Good Quantity
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold text-success">
                                {totalGoodQty.toLocaleString()}
                            </div>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="pb-3">
                            <CardTitle className="text-sm font-medium text-muted-foreground">
                                Damage Quantity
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
                                Total Wastage
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold text-warning">
                                {totalWastage.toFixed(2)} kg
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Filters */}
                <Card>
                    <CardHeader>
                        <div className="flex items-center justify-between">
                            <CardTitle className="text-lg flex items-center gap-2">
                                <Filter className="h-5 w-5" />
                                Filters
                            </CardTitle>
                            <Button variant="outline" size="sm" onClick={clearFilters}>
                                Clear Filters
                            </Button>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                            {/* Search */}
                            <div className="space-y-2">
                                <Label>Search</Label>
                                <div className="relative">
                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                    <Input
                                        placeholder="Job #, Product, Machine..."
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                        className="pl-9"
                                    />
                                </div>
                            </div>

                            {/* Start Date */}
                            <div className="space-y-2">
                                <Label>Start Date</Label>
                                <Popover>
                                    <PopoverTrigger asChild>
                                        <Button
                                            variant="outline"
                                            className={cn(
                                                "w-full justify-start text-left font-normal",
                                                !startDate && "text-muted-foreground"
                                            )}
                                        >
                                            <CalendarIcon className="mr-2 h-4 w-4" />
                                            {startDate ? format(startDate, "PPP") : "Pick a date"}
                                        </Button>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-auto p-0">
                                        <Calendar
                                            mode="single"
                                            selected={startDate}
                                            onSelect={setStartDate}
                                            initialFocus
                                        />
                                    </PopoverContent>
                                </Popover>
                            </div>

                            {/* End Date */}
                            <div className="space-y-2">
                                <Label>End Date</Label>
                                <Popover>
                                    <PopoverTrigger asChild>
                                        <Button
                                            variant="outline"
                                            className={cn(
                                                "w-full justify-start text-left font-normal",
                                                !endDate && "text-muted-foreground"
                                            )}
                                        >
                                            <CalendarIcon className="mr-2 h-4 w-4" />
                                            {endDate ? format(endDate, "PPP") : "Pick a date"}
                                        </Button>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-auto p-0">
                                        <Calendar
                                            mode="single"
                                            selected={endDate}
                                            onSelect={setEndDate}
                                            initialFocus
                                        />
                                    </PopoverContent>
                                </Popover>
                            </div>

                            {/* Machine Filter */}
                            <div className="space-y-2">
                                <Label>Machine</Label>
                                <Select value={filterMachine} onValueChange={setFilterMachine}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="All machines" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">All Machines</SelectItem>
                                        {machines.map((machine) => (
                                            <SelectItem key={machine.id} value={machine.name}>
                                                {machine.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Jobs Table */}
                <Card>
                    <CardHeader>
                        <CardTitle>Production Jobs ({filteredJobs.length})</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="rounded-md border">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Job Number</TableHead>
                                        <TableHead>Date</TableHead>
                                        <TableHead>Product</TableHead>
                                        <TableHead>Machine</TableHead>
                                        <TableHead>Mold</TableHead>
                                        <TableHead>Operator</TableHead>
                                        <TableHead className="text-right">Good Qty</TableHead>
                                        <TableHead className="text-right">Damage Qty</TableHead>
                                        <TableHead className="text-right">Wastage</TableHead>
                                        <TableHead className="text-right">Actions</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {isLoading ? (
                                        <TableRow>
                                            <TableCell colSpan={10} className="text-center py-8">
                                                Loading...
                                            </TableCell>
                                        </TableRow>
                                    ) : filteredJobs.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={10} className="text-center py-8 text-muted-foreground">
                                                No production jobs found
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        filteredJobs.map((job) => (
                                            <TableRow key={job.id}>
                                                <TableCell className="font-mono font-medium">
                                                    {job.job_number}
                                                </TableCell>
                                                <TableCell>
                                                    {format(new Date(job.job_date), "MMM dd, yyyy")}
                                                </TableCell>
                                                <TableCell className="font-medium">
                                                    {job.product_name}
                                                </TableCell>
                                                <TableCell>{job.machine_name}</TableCell>
                                                <TableCell>{job.mold_name}</TableCell>
                                                <TableCell>{job.operator_name || "-"}</TableCell>
                                                <TableCell className="text-right">
                                                    <Badge variant="outline" className="bg-success/10 text-success border-success/20">
                                                        {job.good_qty.toLocaleString()}
                                                    </Badge>
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    <Badge variant="outline" className="bg-destructive/10 text-destructive border-destructive/20">
                                                        {job.damage_qty.toLocaleString()}
                                                    </Badge>
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    {job.wastage_qty ? `${job.wastage_qty} kg` : "-"}
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    <div className="flex justify-end gap-2">
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            onClick={() => fetchJobDetails(job.id)}
                                                        >
                                                            <Eye className="h-4 w-4" />
                                                        </Button>
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            onClick={() => handleDeleteJob(job.id)}
                                                        >
                                                            <Trash2 className="h-4 w-4 text-destructive" />
                                                        </Button>
                                                    </div>
                                                </TableCell>
                                            </TableRow>
                                        ))
                                    )}
                                </TableBody>
                            </Table>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Job Details Dialog */}
            <Dialog open={isDetailsOpen} onOpenChange={setIsDetailsOpen}>
                <DialogContent className="max-w-2xl">
                    <DialogHeader>
                        <DialogTitle>Job Details</DialogTitle>
                        <DialogDescription>
                            Complete information about production job
                        </DialogDescription>
                    </DialogHeader>
                    {selectedJob && (
                        <div className="space-y-6">
                            {/* Job Info */}
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <Label className="text-muted-foreground">Job Number</Label>
                                    <p className="font-mono font-medium">{selectedJob.job_number}</p>
                                </div>
                                <div>
                                    <Label className="text-muted-foreground">Date</Label>
                                    <p>{format(new Date(selectedJob.job_date), "PPP")}</p>
                                </div>
                                <div>
                                    <Label className="text-muted-foreground">Product</Label>
                                    <p className="font-medium">{selectedJob.product_name}</p>
                                </div>
                                <div>
                                    <Label className="text-muted-foreground">Machine</Label>
                                    <p>{selectedJob.machine_name}</p>
                                </div>
                                <div>
                                    <Label className="text-muted-foreground">Mold</Label>
                                    <p>{selectedJob.mold_name}</p>
                                </div>
                                <div>
                                    <Label className="text-muted-foreground">Operator</Label>
                                    <p>{selectedJob.operator_name || "-"}</p>
                                </div>
                            </div>

                            {/* Quantities */}
                            <div>
                                <Label className="text-muted-foreground mb-2 block">Production Quantities</Label>
                                <div className="grid grid-cols-3 gap-4">
                                    <div className="p-3 rounded-lg bg-success/10 border border-success/20">
                                        <p className="text-sm text-muted-foreground">Good Quantity</p>
                                        <p className="text-2xl font-bold text-success">
                                            {selectedJob.good_qty.toLocaleString()}
                                        </p>
                                    </div>
                                    <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20">
                                        <p className="text-sm text-muted-foreground">Damage Quantity</p>
                                        <p className="text-2xl font-bold text-destructive">
                                            {selectedJob.damage_qty.toLocaleString()}
                                        </p>
                                    </div>
                                    <div className="p-3 rounded-lg bg-warning/10 border border-warning/20">
                                        <p className="text-sm text-muted-foreground">Wastage</p>
                                        <p className="text-2xl font-bold text-warning">
                                            {selectedJob.wastage_qty || 0} kg
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {/* Materials Used */}
                            {selectedJob.materials && selectedJob.materials.length > 0 && (
                                <div>
                                    <Label className="text-muted-foreground mb-2 block">Materials Used</Label>
                                    <div className="rounded-md border">
                                        <Table>
                                            <TableHeader>
                                                <TableRow>
                                                    <TableHead>Code</TableHead>
                                                    <TableHead>Material</TableHead>
                                                    <TableHead className="text-right">Quantity</TableHead>
                                                </TableRow>
                                            </TableHeader>
                                            <TableBody>
                                                {selectedJob.materials.map((material, index) => (
                                                    <TableRow key={index}>
                                                        <TableCell className="font-mono">{material.code}</TableCell>
                                                        <TableCell>{material.name}</TableCell>
                                                        <TableCell className="text-right">
                                                            {material.quantity} {material.unit}
                                                        </TableCell>
                                                    </TableRow>
                                                ))}
                                            </TableBody>
                                        </Table>
                                    </div>
                                </div>
                            )}

                            {/* Notes */}
                            {selectedJob.notes && (
                                <div>
                                    <Label className="text-muted-foreground mb-2 block">Notes</Label>
                                    <p className="text-sm p-3 rounded-lg bg-muted/50">
                                        {selectedJob.notes}
                                    </p>
                                </div>
                            )}
                        </div>
                    )}
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}
