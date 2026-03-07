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
import { Badge } from "@/components/ui/badge";
import {
    Loader2,
    TrendingUp,
    TrendingDown,
    DollarSign,
    CheckCircle2,
    Scale,
    PackageOpen,
    FileText,
    Banknote,
    Search,
    ArrowDownLeft,
    ArrowUpRight,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { api } from "@/lib/api";

interface FlatTransaction {
    uid: string;
    id: number;
    partner_id: number;
    partner_name: string;
    partner_phone: string;
    date: string;
    type: string;
    direction: "debit" | "credit";
    description: string;
    amount: number;
}

interface Account {
    id: number;
    name: string;
    phone: string;
    balance: number;
}

interface PartnerStatement {
    partner: { id: number; name: string };
    transactions: Array<{
        id: number; date: string; type: string;
        description: string; amount: number;
        direction: "debit" | "credit"; running_balance: number;
    }>;
    currentBalance: number;
}

export default function AccountsLedger() {
    const [activeTab, setActiveTab] = useState("suppliers");

    // Flat transaction lists
    const [supplierTxns, setSupplierTxns] = useState<FlatTransaction[]>([]);
    const [customerTxns, setCustomerTxns] = useState<FlatTransaction[]>([]);

    // Summary balances per partner (for totals)
    const [suppliers, setSuppliers] = useState<Account[]>([]);
    const [customers, setCustomers] = useState<Account[]>([]);

    const [isLoading, setIsLoading] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");

    // Settle dialog
    const [isSettleOpen, setIsSettleOpen] = useState(false);
    const [settleType, setSettleType] = useState<"payment" | "receipt">("payment");
    const [settlePartner, setSettlePartner] = useState<{ id: number; name: string; balance: number } | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [settleForm, setSettleForm] = useState({
        payment_date: new Date().toISOString().split("T")[0],
        amount: 0,
        payment_method: "cash",
        notes: "",
    });

    const { toast } = useToast();

    useEffect(() => {
        fetchAll();
    }, []);

    const fetchAll = async () => {
        setIsLoading(true);
        try {
            const [sAcc, cAcc, sTxns, cTxns] = await Promise.all([
                api.get("/accounts/suppliers"),
                api.get("/accounts/customers"),
                api.get("/accounts/suppliers/transactions/all"),
                api.get("/accounts/customers/transactions/all"),
            ]);
            if (sAcc.success) setSuppliers(sAcc.data);
            if (cAcc.success) setCustomers(cAcc.data);
            if (sTxns.success) setSupplierTxns(sTxns.data);
            if (cTxns.success) setCustomerTxns(cTxns.data);
        } catch (e) {
            console.error("Fetch accounts error:", e);
            toast({ title: "Error", description: "Unable to load account data", variant: "destructive" });
        } finally {
            setIsLoading(false);
        }
    };

    const openSettle = (partner: Account, type: "payment" | "receipt") => {
        setSettleType(type);
        setSettlePartner({ id: partner.id, name: partner.name, balance: parseFloat(partner.balance?.toString() || "0") });
        setSettleForm({
            payment_date: new Date().toISOString().split("T")[0],
            amount: Math.max(0, parseFloat(partner.balance?.toString() || "0")),
            payment_method: "cash",
            notes: "",
        });
        setIsSettleOpen(true);
    };

    const openSettleFromTxn = (partnerId: number, partnerName: string, type: "payment" | "receipt") => {
        const acc = type === "payment"
            ? suppliers.find(s => s.id === partnerId)
            : customers.find(c => c.id === partnerId);
        const bal = parseFloat(acc?.balance?.toString() || "0");
        setSettleType(type);
        setSettlePartner({ id: partnerId, name: partnerName, balance: bal });
        setSettleForm({
            payment_date: new Date().toISOString().split("T")[0],
            amount: Math.max(0, bal),
            payment_method: "cash",
            notes: "",
        });
        setIsSettleOpen(true);
    };

    const handleSettle = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!settlePartner || settleForm.amount <= 0) {
            toast({ title: "Validation Error", description: "Enter a valid amount", variant: "destructive" });
            return;
        }
        setIsSaving(true);
        try {
            const endpoint = settleType === "payment" ? "/accounts/payment" : "/accounts/receipt";
            const res = await api.post(endpoint, {
                payment_date: settleForm.payment_date,
                partner_id: settlePartner.id,
                amount: settleForm.amount,
                payment_method: settleForm.payment_method,
                notes: settleForm.notes,
            });
            if (res.success) {
                toast({ title: "Success", description: `${settleType === "payment" ? "Payment" : "Receipt"} recorded` });
                setIsSettleOpen(false);
                fetchAll();
            } else {
                toast({ title: "Error", description: res.message || "Failed", variant: "destructive" });
            }
        } catch (e) {
            console.error("Settle error:", e);
            toast({ title: "Error", description: "Unable to record settlement", variant: "destructive" });
        } finally {
            setIsSaving(false);
        }
    };

    // ── Helpers ────────────────────────────────────────────────────────────
    const fmt = (n: number | string | undefined) =>
        `Rs. ${parseFloat(n?.toString() || "0").toLocaleString("en-LK", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

    const totalSupplierBalance = suppliers.reduce((s, a) => s + parseFloat(a.balance?.toString() || "0"), 0);
    const totalCustomerBalance = customers.reduce((s, a) => s + parseFloat(a.balance?.toString() || "0"), 0);
    const netPosition = totalCustomerBalance - totalSupplierBalance;

    const getTypeBadge = (type: string, direction: string) => {
        const classes: Record<string, string> = {
            "Inventory Purchase": "text-orange-600 border-orange-200 bg-orange-50",
            "Credit Payment": "text-green-600 border-green-200 bg-green-50",
            "Sales Invoice": "text-blue-600 border-blue-200 bg-blue-50",
            "Credit Receipt": "text-purple-600 border-purple-200 bg-purple-50",
        };
        return (
            <Badge variant="outline" className={cn("whitespace-nowrap text-xs", classes[type] || "")}>
                {direction === "debit" ? (
                    <ArrowUpRight className="h-3 w-3 mr-1 inline" />
                ) : (
                    <ArrowDownLeft className="h-3 w-3 mr-1 inline" />
                )}
                {type}
            </Badge>
        );
    };

    const filterTxns = (txns: FlatTransaction[]) =>
        searchQuery
            ? txns.filter(t =>
                t.partner_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                t.description.toLowerCase().includes(searchQuery.toLowerCase())
            )
            : txns;

    const partnerBalance = (id: number, list: Account[]) => {
        const acc = list.find(a => a.id === id);
        return parseFloat(acc?.balance?.toString() || "0");
    };

    return (
        <AppLayout
            title="Partners Accounts"
            subtitle="Every credit transaction with suppliers and customers — record settlements below"
        >


            {/* ── Search ─────────────────────────────────────────────────── */}
            <div className="relative max-w-sm mb-4">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                    placeholder="Search partner or description..."
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    className="pl-10"
                />
            </div>

            {/* ── Tabs ───────────────────────────────────────────────────── */}
            <Tabs value={activeTab} onValueChange={setActiveTab}>
                <TabsList className="grid w-full max-w-sm grid-cols-2 mb-4">
                    <TabsTrigger value="suppliers">
                        <TrendingUp className="h-4 w-4 mr-2 text-destructive" />
                        Supplier Payables
                    </TabsTrigger>
                    <TabsTrigger value="customers">
                        <TrendingDown className="h-4 w-4 mr-2 text-green-600" />
                        Customer Receivables
                    </TabsTrigger>
                </TabsList>

                {/* ── Supplier Transactions ──────────────────────────────── */}
                <TabsContent value="suppliers">
                    <Card>
                        <CardHeader className="pb-3">
                            <CardTitle className="text-base">All Supplier Credit Transactions</CardTitle>
                            <p className="text-sm text-muted-foreground flex items-center gap-1 mt-0.5">
                                <PackageOpen className="h-3.5 w-3.5" />
                                Credit purchases from <strong>&nbsp;Raw Materials Inventory&nbsp;</strong> + payments recorded here
                            </p>
                        </CardHeader>
                        <CardContent className="p-0">
                            {isLoading ? (
                                <div className="flex justify-center py-12">
                                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                                </div>
                            ) : filterTxns(supplierTxns).length === 0 ? (
                                <div className="text-center py-12 text-muted-foreground px-6">
                                    <PackageOpen className="h-10 w-10 mx-auto mb-3 opacity-40" />
                                    <p>No credit supplier transactions yet</p>
                                    <p className="text-xs mt-1">Add inventory with Payment Method = Credit in the Raw Materials page.</p>
                                </div>
                            ) : (
                                <div className="overflow-x-auto">
                                    <Table>
                                        <TableHeader>
                                            <TableRow className="bg-muted/40">
                                                <TableHead>Date</TableHead>
                                                <TableHead>Supplier</TableHead>
                                                <TableHead>Type</TableHead>
                                                <TableHead>Description</TableHead>
                                                <TableHead className="text-right">Purchased (Dr)</TableHead>
                                                <TableHead className="text-right">Paid (Cr)</TableHead>
                                                <TableHead className="text-right">Partner Balance</TableHead>
                                                <TableHead className="text-center">Settle</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {filterTxns(supplierTxns).map((tx) => {
                                                const bal = partnerBalance(tx.partner_id, suppliers);
                                                const isSettled = bal <= 0;
                                                return (
                                                    <TableRow key={tx.uid}
                                                        className={cn(tx.direction === "credit" && "bg-green-50/40")}
                                                    >
                                                        <TableCell className="text-sm whitespace-nowrap text-muted-foreground">
                                                            {new Date(tx.date).toLocaleDateString("en-GB")}
                                                        </TableCell>
                                                        <TableCell className="font-medium whitespace-nowrap">
                                                            {tx.partner_name}
                                                            {tx.partner_phone && (
                                                                <span className="block text-xs text-muted-foreground font-normal">{tx.partner_phone}</span>
                                                            )}
                                                        </TableCell>
                                                        <TableCell>{getTypeBadge(tx.type, tx.direction)}</TableCell>
                                                        <TableCell className="text-sm text-muted-foreground max-w-xs">
                                                            {tx.description}
                                                        </TableCell>
                                                        <TableCell className="text-right font-mono">
                                                            {tx.direction === "debit"
                                                                ? <span className="text-destructive">{fmt(tx.amount)}</span>
                                                                : <span className="text-muted-foreground">—</span>}
                                                        </TableCell>
                                                        <TableCell className="text-right font-mono">
                                                            {tx.direction === "credit"
                                                                ? <span className="text-green-600">{fmt(tx.amount)}</span>
                                                                : <span className="text-muted-foreground">—</span>}
                                                        </TableCell>
                                                        <TableCell className="text-right">
                                                            {isSettled ? (
                                                                <span className="inline-flex items-center gap-1 text-xs text-green-600 font-medium">
                                                                    <CheckCircle2 className="h-3.5 w-3.5" /> Settled
                                                                </span>
                                                            ) : (
                                                                <span className="font-mono font-semibold text-destructive text-sm">{fmt(bal)}</span>
                                                            )}
                                                        </TableCell>
                                                        <TableCell className="text-center">
                                                            {!isSettled && (
                                                                <Button
                                                                    size="sm"
                                                                    variant="default"
                                                                    onClick={() => openSettleFromTxn(tx.partner_id, tx.partner_name, "payment")}
                                                                >
                                                                    <Banknote className="h-3.5 w-3.5 mr-1" />
                                                                    Record Payment
                                                                </Button>
                                                            )}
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
                </TabsContent>

                {/* ── Customer Transactions ──────────────────────────────── */}
                <TabsContent value="customers">
                    <Card>
                        <CardHeader className="pb-3">
                            <CardTitle className="text-base">All Customer Credit Transactions</CardTitle>
                            <p className="text-sm text-muted-foreground flex items-center gap-1 mt-0.5">
                                <FileText className="h-3.5 w-3.5" />
                                Credit invoices from <strong>&nbsp;Create Invoice&nbsp;</strong> + receipts recorded here
                            </p>
                        </CardHeader>
                        <CardContent className="p-0">
                            {isLoading ? (
                                <div className="flex justify-center py-12">
                                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                                </div>
                            ) : filterTxns(customerTxns).length === 0 ? (
                                <div className="text-center py-12 text-muted-foreground px-6">
                                    <FileText className="h-10 w-10 mx-auto mb-3 opacity-40" />
                                    <p>No credit customer transactions yet</p>
                                    <p className="text-xs mt-1">Create an invoice with Payment Method = Credit in the Create Invoice page.</p>
                                </div>
                            ) : (
                                <div className="overflow-x-auto">
                                    <Table>
                                        <TableHeader>
                                            <TableRow className="bg-muted/40">
                                                <TableHead>Date</TableHead>
                                                <TableHead>Customer</TableHead>
                                                <TableHead>Type</TableHead>
                                                <TableHead>Description</TableHead>
                                                <TableHead className="text-right">Invoiced (Dr)</TableHead>
                                                <TableHead className="text-right">Received (Cr)</TableHead>
                                                <TableHead className="text-right">Partner Balance</TableHead>
                                                <TableHead className="text-center">Settle</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {filterTxns(customerTxns).map((tx) => {
                                                const bal = partnerBalance(tx.partner_id, customers);
                                                const isSettled = bal <= 0;
                                                return (
                                                    <TableRow key={tx.uid}
                                                        className={cn(tx.direction === "credit" && "bg-green-50/40")}
                                                    >
                                                        <TableCell className="text-sm whitespace-nowrap text-muted-foreground">
                                                            {new Date(tx.date).toLocaleDateString("en-GB")}
                                                        </TableCell>
                                                        <TableCell className="font-medium whitespace-nowrap">
                                                            {tx.partner_name}
                                                            {tx.partner_phone && (
                                                                <span className="block text-xs text-muted-foreground font-normal">{tx.partner_phone}</span>
                                                            )}
                                                        </TableCell>
                                                        <TableCell>{getTypeBadge(tx.type, tx.direction)}</TableCell>
                                                        <TableCell className="text-sm text-muted-foreground max-w-xs">
                                                            {tx.description}
                                                        </TableCell>
                                                        <TableCell className="text-right font-mono">
                                                            {tx.direction === "debit"
                                                                ? <span className="text-destructive">{fmt(tx.amount)}</span>
                                                                : <span className="text-muted-foreground">—</span>}
                                                        </TableCell>
                                                        <TableCell className="text-right font-mono">
                                                            {tx.direction === "credit"
                                                                ? <span className="text-green-600">{fmt(tx.amount)}</span>
                                                                : <span className="text-muted-foreground">—</span>}
                                                        </TableCell>
                                                        <TableCell className="text-right">
                                                            {isSettled ? (
                                                                <span className="inline-flex items-center gap-1 text-xs text-green-600 font-medium">
                                                                    <CheckCircle2 className="h-3.5 w-3.5" /> Settled
                                                                </span>
                                                            ) : (
                                                                <span className="font-mono font-semibold text-destructive text-sm">{fmt(bal)}</span>
                                                            )}
                                                        </TableCell>
                                                        <TableCell className="text-center">
                                                            {!isSettled && (
                                                                <Button
                                                                    size="sm"
                                                                    variant="default"
                                                                    onClick={() => openSettleFromTxn(tx.partner_id, tx.partner_name, "receipt")}
                                                                >
                                                                    <Banknote className="h-3.5 w-3.5 mr-1" />
                                                                    Record Receipt
                                                                </Button>
                                                            )}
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
                </TabsContent>
            </Tabs>

            {/* ── Settlement Dialog ─────────────────────────────────────── */}
            <Dialog open={isSettleOpen} onOpenChange={setIsSettleOpen}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <DollarSign className="h-5 w-5 text-primary" />
                            Record {settleType === "payment" ? "Payment to Supplier" : "Receipt from Customer"}
                        </DialogTitle>
                        <DialogDescription>
                            {settleType === "payment"
                                ? `Paying credit balance for ${settlePartner?.name}`
                                : `Recording payment received from ${settlePartner?.name}`}
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSettle} className="space-y-4">
                        {settlePartner && (
                            <div className="p-3 rounded-lg bg-muted/40 text-sm flex items-center justify-between">
                                <span className="text-muted-foreground">Outstanding balance for {settlePartner.name}:</span>
                                <span className="font-semibold text-destructive font-mono">{fmt(settlePartner.balance)}</span>
                            </div>
                        )}

                        <div className="space-y-2">
                            <Label>Date *</Label>
                            <Input
                                type="date"
                                value={settleForm.payment_date}
                                onChange={e => setSettleForm({ ...settleForm, payment_date: e.target.value })}
                                required
                            />
                        </div>

                        <div className="space-y-2">
                            <Label>Amount (Rs.) *</Label>
                            <Input
                                type="number"
                                step="0.01"
                                min="0.01"
                                placeholder="0.00"
                                value={settleForm.amount || ""}
                                onChange={e => setSettleForm({ ...settleForm, amount: parseFloat(e.target.value) || 0 })}
                                required
                            />
                            {settlePartner && settleForm.amount > 0 && (
                                <p className="text-xs text-muted-foreground">
                                    Balance after:{" "}
                                    <span className={cn("font-semibold", (settlePartner.balance - settleForm.amount) > 0 ? "text-destructive" : "text-green-600")}>
                                        {fmt(Math.max(0, settlePartner.balance - settleForm.amount))}
                                    </span>
                                </p>
                            )}
                        </div>

                        <div className="space-y-2">
                            <Label>Payment Method *</Label>
                            <Select
                                value={settleForm.payment_method}
                                onValueChange={v => setSettleForm({ ...settleForm, payment_method: v })}
                            >
                                <SelectTrigger><SelectValue /></SelectTrigger>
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
                                placeholder="Optional notes..."
                                value={settleForm.notes}
                                onChange={e => setSettleForm({ ...settleForm, notes: e.target.value })}
                                rows={2}
                            />
                        </div>

                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setIsSettleOpen(false)}>
                                Cancel
                            </Button>
                            <Button type="submit" disabled={isSaving}>
                                {isSaving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                                <DollarSign className="h-4 w-4 mr-2" />
                                Record {settleType === "payment" ? "Payment" : "Receipt"}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}
