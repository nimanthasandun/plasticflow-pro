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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Plus, Loader2, DollarSign, TrendingUp, TrendingDown } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

interface Account {
    id: number;
    name: string;
    phone: string;
    email: string;
    total_purchases?: number;
    total_payments?: number;
    total_sales?: number;
    total_receipts?: number;
    balance: number;
}

const API_URL = "http://localhost:5000/api";

export default function AccountsLedger() {
    const [activeTab, setActiveTab] = useState("suppliers");
    const [suppliers, setSuppliers] = useState<Account[]>([]);
    const [customers, setCustomers] = useState<Account[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [selectedAccount, setSelectedAccount] = useState<Account | null>(null);
    const { toast } = useToast();

    const [formData, setFormData] = useState({
        payment_date: new Date().toISOString().split("T")[0],
        amount: 0,
        payment_method: "cash",
        notes: "",
    });

    useEffect(() => {
        fetchSuppliers();
        fetchCustomers();
    }, []);

    const fetchSuppliers = async () => {
        setIsLoading(true);
        try {
            const token = localStorage.getItem("token");
            const response = await fetch(`${API_URL}/accounts/suppliers`, {
                headers: { Authorization: `Bearer ${token}` },
            });
            const data = await response.json();
            if (data.success) {
                setSuppliers(data.data);
            }
        } catch (error) {
            console.error("Fetch suppliers error:", error);
        } finally {
            setIsLoading(false);
        }
    };

    const fetchCustomers = async () => {
        setIsLoading(true);
        try {
            const token = localStorage.getItem("token");
            const response = await fetch(`${API_URL}/accounts/customers`, {
                headers: { Authorization: `Bearer ${token}` },
            });
            const data = await response.json();
            if (data.success) {
                setCustomers(data.data);
            }
        } catch (error) {
            console.error("Fetch customers error:", error);
        } finally {
            setIsLoading(false);
        }
    };

    const handleOpenDialog = (account: Account, type: "payment" | "receipt") => {
        setSelectedAccount({ ...account, type } as any);
        setIsDialogOpen(true);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSaving(true);

        if (!selectedAccount || formData.amount <= 0) {
            toast({
                title: "Validation Error",
                description: "Please enter a valid amount",
                variant: "destructive",
            });
            setIsSaving(false);
            return;
        }

        const endpoint = (selectedAccount as any).type === "payment" ? "payment" : "receipt";

        try {
            const token = localStorage.getItem("token");
            const response = await fetch(`${API_URL}/accounts/${endpoint}`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                    payment_date: formData.payment_date,
                    partner_id: selectedAccount.id,
                    amount: formData.amount,
                    payment_method: formData.payment_method,
                    notes: formData.notes,
                }),
            });

            const data = await response.json();

            if (data.success) {
                toast({
                    title: "Success",
                    description: `${endpoint === "payment" ? "Payment" : "Receipt"} recorded successfully`,
                });
                setIsDialogOpen(false);
                resetForm();
                fetchSuppliers();
                fetchCustomers();
            } else {
                toast({
                    title: "Error",
                    description: data.message || `Failed to record ${endpoint}`,
                    variant: "destructive",
                });
            }
        } catch (error) {
            console.error(`Record ${endpoint} error:`, error);
            toast({
                title: "Error",
                description: `Unable to record ${endpoint}`,
                variant: "destructive",
            });
        } finally {
            setIsSaving(false);
        }
    };

    const resetForm = () => {
        setFormData({
            payment_date: new Date().toISOString().split("T")[0],
            amount: 0,
            payment_method: "cash",
            notes: "",
        });
        setSelectedAccount(null);
    };

    const totalSupplierBalance = suppliers.reduce((sum, s) => sum + parseFloat(s.balance.toString()), 0);
    const totalCustomerBalance = customers.reduce((sum, c) => sum + parseFloat(c.balance.toString()), 0);

    return (
        <AppLayout title="Accounts Ledger" subtitle="Track supplier and customer accounts">
            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                <Card>
                    <CardHeader className="pb-3">
                        <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                            <TrendingUp className="h-4 w-4 text-destructive" />
                            Total Payable (Suppliers)
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-destructive">
                            Rs. {totalSupplierBalance.toLocaleString()}
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">
                            Outstanding balance to suppliers
                        </p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="pb-3">
                        <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                            <TrendingDown className="h-4 w-4 text-success" />
                            Total Receivable (Customers)
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-success">
                            Rs. {totalCustomerBalance.toLocaleString()}
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">
                            Outstanding balance from customers
                        </p>
                    </CardContent>
                </Card>
            </div>

            {/* Tabs */}
            <Tabs value={activeTab} onValueChange={setActiveTab}>
                <TabsList className="grid w-full max-w-md grid-cols-2">
                    <TabsTrigger value="suppliers">Supplier Accounts</TabsTrigger>
                    <TabsTrigger value="customers">Customer Accounts</TabsTrigger>
                </TabsList>

                {/* Supplier Accounts Tab */}
                <TabsContent value="suppliers">
                    <Card>
                        <CardHeader>
                            <CardTitle>Supplier Accounts</CardTitle>
                            <p className="text-sm text-muted-foreground">
                                Inventory purchases and payments to suppliers
                            </p>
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
                                                <TableHead>Supplier Name</TableHead>
                                                <TableHead>Contact</TableHead>
                                                <TableHead className="text-right">Total Purchases</TableHead>
                                                <TableHead className="text-right">Total Payments</TableHead>
                                                <TableHead className="text-right">Balance</TableHead>
                                                <TableHead className="text-center">Action</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {suppliers.length === 0 ? (
                                                <TableRow>
                                                    <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                                                        No supplier transactions yet
                                                    </TableCell>
                                                </TableRow>
                                            ) : (
                                                suppliers.map((supplier) => (
                                                    <TableRow key={supplier.id}>
                                                        <TableCell className="font-medium">{supplier.name}</TableCell>
                                                        <TableCell className="text-sm text-muted-foreground">
                                                            {supplier.phone}
                                                        </TableCell>
                                                        <TableCell className="text-right font-mono">
                                                            Rs. {parseFloat(supplier.total_purchases?.toString() || "0").toLocaleString()}
                                                        </TableCell>
                                                        <TableCell className="text-right font-mono">
                                                            Rs. {parseFloat(supplier.total_payments?.toString() || "0").toLocaleString()}
                                                        </TableCell>
                                                        <TableCell className="text-right">
                                                            <span
                                                                className={cn(
                                                                    "font-bold text-lg",
                                                                    parseFloat(supplier.balance.toString()) > 0
                                                                        ? "text-destructive"
                                                                        : "text-success"
                                                                )}
                                                            >
                                                                Rs. {parseFloat(supplier.balance.toString()).toLocaleString()}
                                                            </span>
                                                        </TableCell>
                                                        <TableCell className="text-center">
                                                            {parseFloat(supplier.balance.toString()) > 0 && (
                                                                <Button
                                                                    size="sm"
                                                                    onClick={() => handleOpenDialog(supplier, "payment")}
                                                                >
                                                                    <DollarSign className="h-4 w-4 mr-1" />
                                                                    Pay
                                                                </Button>
                                                            )}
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
                </TabsContent>

                {/* Customer Accounts Tab */}
                <TabsContent value="customers">
                    <Card>
                        <CardHeader>
                            <CardTitle>Customer Accounts</CardTitle>
                            <p className="text-sm text-muted-foreground">
                                Sales invoices and receipts from customers
                            </p>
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
                                                <TableHead>Customer Name</TableHead>
                                                <TableHead>Contact</TableHead>
                                                <TableHead className="text-right">Total Sales</TableHead>
                                                <TableHead className="text-right">Total Receipts</TableHead>
                                                <TableHead className="text-right">Balance</TableHead>
                                                <TableHead className="text-center">Action</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {customers.length === 0 ? (
                                                <TableRow>
                                                    <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                                                        No customer transactions yet
                                                    </TableCell>
                                                </TableRow>
                                            ) : (
                                                customers.map((customer) => (
                                                    <TableRow key={customer.id}>
                                                        <TableCell className="font-medium">{customer.name}</TableCell>
                                                        <TableCell className="text-sm text-muted-foreground">
                                                            {customer.phone}
                                                        </TableCell>
                                                        <TableCell className="text-right font-mono">
                                                            Rs. {parseFloat(customer.total_sales?.toString() || "0").toLocaleString()}
                                                        </TableCell>
                                                        <TableCell className="text-right font-mono">
                                                            Rs. {parseFloat(customer.total_receipts?.toString() || "0").toLocaleString()}
                                                        </TableCell>
                                                        <TableCell className="text-right">
                                                            <span
                                                                className={cn(
                                                                    "font-bold text-lg",
                                                                    parseFloat(customer.balance.toString()) > 0
                                                                        ? "text-success"
                                                                        : "text-muted-foreground"
                                                                )}
                                                            >
                                                                Rs. {parseFloat(customer.balance.toString()).toLocaleString()}
                                                            </span>
                                                        </TableCell>
                                                        <TableCell className="text-center">
                                                            {parseFloat(customer.balance.toString()) > 0 && (
                                                                <Button
                                                                    size="sm"
                                                                    variant="outline"
                                                                    onClick={() => handleOpenDialog(customer, "receipt")}
                                                                >
                                                                    <DollarSign className="h-4 w-4 mr-1" />
                                                                    Receive
                                                                </Button>
                                                            )}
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
                </TabsContent>
            </Tabs>

            {/* Payment/Receipt Dialog */}
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>
                            Record {(selectedAccount as any)?.type === "payment" ? "Payment" : "Receipt"}
                        </DialogTitle>
                        <DialogDescription>
                            {(selectedAccount as any)?.type === "payment"
                                ? `Record payment to ${selectedAccount?.name}`
                                : `Record receipt from ${selectedAccount?.name}`}
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="space-y-2">
                            <Label>Date *</Label>
                            <Input
                                type="date"
                                value={formData.payment_date}
                                onChange={(e) => setFormData({ ...formData, payment_date: e.target.value })}
                                required
                            />
                        </div>

                        <div className="space-y-2">
                            <Label>Amount *</Label>
                            <Input
                                type="number"
                                step="0.01"
                                placeholder="0.00"
                                value={formData.amount || ""}
                                onChange={(e) => setFormData({ ...formData, amount: parseFloat(e.target.value) || 0 })}
                                required
                            />
                            <p className="text-xs text-muted-foreground">
                                Outstanding balance: Rs. {parseFloat(selectedAccount?.balance.toString() || "0").toLocaleString()}
                            </p>
                        </div>

                        <div className="space-y-2">
                            <Label>Payment Method *</Label>
                            <Select
                                value={formData.payment_method}
                                onValueChange={(value) => setFormData({ ...formData, payment_method: value })}
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="cash">Cash</SelectItem>
                                    <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                                    <SelectItem value="cheque">Cheque</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <Label>Notes</Label>
                            <Textarea
                                placeholder="Additional notes..."
                                value={formData.notes}
                                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                                rows={3}
                            />
                        </div>

                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                                Cancel
                            </Button>
                            <Button type="submit" disabled={isSaving}>
                                {isSaving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                                <DollarSign className="h-4 w-4 mr-2" />
                                Record {(selectedAccount as any)?.type === "payment" ? "Payment" : "Receipt"}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}
