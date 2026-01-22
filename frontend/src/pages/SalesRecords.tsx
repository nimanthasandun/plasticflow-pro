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
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Plus, Loader2, DollarSign, CreditCard, Banknote, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

interface Customer {
    id: number;
    name: string;
}

interface Product {
    id: number;
    name: string;
    product_code: string;
    available_stock: number;
}

interface SaleItem {
    id: string;
    product_id: string;
    product_name: string;
    quantity: number;
    unit_price: number;
    total: number;
    stock_available: number;
}

interface Sale {
    id: number;
    sale_date: string;
    customer_name: string;
    total_amount: number;
    payment_method: string;
    payment_status: string;
    created_by_name: string;
    items: {
        product_name: string;
        quantity: number;
        unit_price: number;
        total: number;
    }[];
}

const API_URL = "http://localhost:5000/api";

export default function SalesRecords() {
    const [customers, setCustomers] = useState<Customer[]>([]);
    const [products, setProducts] = useState<Product[]>([]);
    const [sales, setSales] = useState<Sale[]>([]);
    const [stats, setStats] = useState({
        totalSales: 0,
        cashAmount: 0,
        creditAmount: 0,
        pendingAmount: 0,
    });
    const [isLoading, setIsLoading] = useState(false);
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const { toast } = useToast();

    const [formData, setFormData] = useState({
        sale_date: new Date().toISOString().split("T")[0],
        customer_id: "",
        payment_method: "cash",
        payment_status: "paid",
        notes: "",
    });

    const [items, setItems] = useState<SaleItem[]>([
        {
            id: "1",
            product_id: "",
            product_name: "",
            quantity: 1,
            unit_price: 0,
            total: 0,
            stock_available: 0,
        },
    ]);

    useEffect(() => {
        fetchCustomers();
        fetchProducts();
        fetchSales();
        fetchStats();
    }, []);

    const fetchCustomers = async () => {
        try {
            const token = localStorage.getItem("token");
            const response = await fetch(`${API_URL}/partners?type=customer`, {
                headers: { Authorization: `Bearer ${token}` },
            });
            const data = await response.json();
            if (data.success) {
                setCustomers(data.data);
            }
        } catch (error) {
            console.error("Fetch customers error:", error);
        }
    };

    const fetchProducts = async () => {
        try {
            const token = localStorage.getItem("token");
            const response = await fetch(`${API_URL}/production/finished-products`, {
                headers: { Authorization: `Bearer ${token}` },
            });
            const data = await response.json();
            if (data.success) {
                setProducts(data.data);
            }
        } catch (error) {
            console.error("Fetch products error:", error);
        }
    };

    const fetchSales = async () => {
        setIsLoading(true);
        try {
            const token = localStorage.getItem("token");
            const response = await fetch(`${API_URL}/sales`, {
                headers: { Authorization: `Bearer ${token}` },
            });
            const data = await response.json();
            if (data.success) {
                setSales(data.data);
            }
        } catch (error) {
            console.error("Fetch sales error:", error);
        } finally {
            setIsLoading(false);
        }
    };

    const fetchStats = async () => {
        try {
            const token = localStorage.getItem("token");
            const response = await fetch(`${API_URL}/sales/stats`, {
                headers: { Authorization: `Bearer ${token}` },
            });
            const data = await response.json();
            if (data.success) {
                setStats(data.data);
            }
        } catch (error) {
            console.error("Fetch stats error:", error);
        }
    };

    const addItem = () => {
        setItems([
            ...items,
            {
                id: Date.now().toString(),
                product_id: "",
                product_name: "",
                quantity: 1,
                unit_price: 0,
                total: 0,
                stock_available: 0,
            },
        ]);
    };

    const removeItem = (id: string) => {
        if (items.length > 1) {
            setItems(items.filter((item) => item.id !== id));
        }
    };

    const updateProduct = (id: string, productId: string) => {
        const product = products.find((p) => p.id === parseInt(productId));
        setItems(
            items.map((item) =>
                item.id === id
                    ? {
                        ...item,
                        product_id: productId,
                        product_name: product?.name || "",
                        stock_available: product?.available_stock || 0,
                        total: item.unit_price * item.quantity,
                    }
                    : item
            )
        );
    };

    const updateQty = (id: string, qty: number) => {
        setItems(
            items.map((item) =>
                item.id === id ? { ...item, quantity: qty, total: item.unit_price * qty } : item
            )
        );
    };

    const updatePrice = (id: string, price: number) => {
        setItems(
            items.map((item) =>
                item.id === id ? { ...item, unit_price: price, total: price * item.quantity } : item
            )
        );
    };

    const totalAmount = items.reduce((sum, item) => sum + item.total, 0);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSaving(true);

        const validItems = items.filter((item) => item.product_id && item.quantity > 0);
        if (validItems.length === 0) {
            toast({
                title: "Validation Error",
                description: "Please add at least one product",
                variant: "destructive",
            });
            setIsSaving(false);
            return;
        }

        // Check stock
        const insufficientStock = validItems.find((item) => item.quantity > item.stock_available);
        if (insufficientStock) {
            toast({
                title: "Stock Error",
                description: `Insufficient stock for ${insufficientStock.product_name}`,
                variant: "destructive",
            });
            setIsSaving(false);
            return;
        }

        try {
            const token = localStorage.getItem("token");
            const response = await fetch(`${API_URL}/sales`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                    sale_date: formData.sale_date,
                    customer_id: formData.customer_id ? parseInt(formData.customer_id) : null,
                    payment_method: formData.payment_method,
                    payment_status: formData.payment_status,
                    notes: formData.notes,
                    items: validItems.map((item) => ({
                        product_id: parseInt(item.product_id),
                        quantity: item.quantity,
                        unit_price: item.unit_price,
                    })),
                }),
            });

            const data = await response.json();

            if (data.success) {
                toast({
                    title: "Success",
                    description: "Sale recorded successfully",
                });
                setIsDialogOpen(false);
                resetForm();
                fetchSales();
                fetchStats();
                fetchProducts(); // Refresh to show updated stock
            } else {
                toast({
                    title: "Error",
                    description: data.message || "Failed to record sale",
                    variant: "destructive",
                });
            }
        } catch (error) {
            console.error("Create sale error:", error);
            toast({
                title: "Error",
                description: "Unable to record sale",
                variant: "destructive",
            });
        } finally {
            setIsSaving(false);
        }
    };

    const resetForm = () => {
        setFormData({
            sale_date: new Date().toISOString().split("T")[0],
            customer_id: "",
            payment_method: "cash",
            payment_status: "paid",
            notes: "",
        });
        setItems([
            {
                id: "1",
                product_id: "",
                product_name: "",
                quantity: 1,
                unit_price: 0,
                total: 0,
                stock_available: 0,
            },
        ]);
    };

    return (
        <AppLayout title="Sales Records" subtitle="Record and track sales transactions">
            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
                <Card>
                    <CardHeader className="pb-3">
                        <CardTitle className="text-sm font-medium text-muted-foreground">
                            Total Sales
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.totalSales}</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="pb-3">
                        <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                            <Banknote className="h-4 w-4" />
                            Cash Sales
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-success">
                            Rs. {stats.cashAmount.toLocaleString()}
                        </div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="pb-3">
                        <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                            <CreditCard className="h-4 w-4" />
                            Credit Sales
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-primary">
                            Rs. {stats.creditAmount.toLocaleString()}
                        </div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="pb-3">
                        <CardTitle className="text-sm font-medium text-muted-foreground">
                            Pending Payments
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-warning">
                            Rs. {stats.pendingAmount.toLocaleString()}
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Action Button */}
            <div className="flex justify-end mb-6">
                <Button onClick={() => setIsDialogOpen(true)}>
                    <Plus className="h-4 w-4 mr-2" />
                    Record New Sale
                </Button>
            </div>

            {/* Sales Table */}
            <Card>
                <CardHeader>
                    <CardTitle>Recent Sales</CardTitle>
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
                                        <TableHead>Date</TableHead>
                                        <TableHead>Customer</TableHead>
                                        <TableHead>Items</TableHead>
                                        <TableHead className="text-right">Amount</TableHead>
                                        <TableHead>Payment</TableHead>
                                        <TableHead>Status</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {sales.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                                                No sales recorded yet
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        sales.map((sale) => (
                                            <TableRow key={sale.id}>
                                                <TableCell className="font-medium">
                                                    {format(new Date(sale.sale_date), "MMM dd, yyyy")}
                                                </TableCell>
                                                <TableCell>{sale.customer_name || "Walk-in Customer"}</TableCell>
                                                <TableCell className="text-sm text-muted-foreground">
                                                    {sale.items.length} item(s)
                                                </TableCell>
                                                <TableCell className="text-right font-bold text-lg">
                                                    Rs. {parseFloat(sale.total_amount.toString()).toLocaleString()}
                                                </TableCell>
                                                <TableCell>
                                                    <span
                                                        className={cn(
                                                            "inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium",
                                                            sale.payment_method === "cash"
                                                                ? "bg-success/10 text-success"
                                                                : "bg-primary/10 text-primary"
                                                        )}
                                                    >
                                                        {sale.payment_method === "cash" ? (
                                                            <Banknote className="h-3 w-3" />
                                                        ) : (
                                                            <CreditCard className="h-3 w-3" />
                                                        )}
                                                        {sale.payment_method.toUpperCase()}
                                                    </span>
                                                </TableCell>
                                                <TableCell>
                                                    <span
                                                        className={cn(
                                                            "status-badge",
                                                            sale.payment_status === "paid"
                                                                ? "status-badge-success"
                                                                : "status-badge-warning"
                                                        )}
                                                    >
                                                        {sale.payment_status === "paid" ? "Paid" : "Pending"}
                                                    </span>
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

            {/* Record Sale Dialog */}
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>Record New Sale</DialogTitle>
                        <DialogDescription>
                            Record a sale transaction with cash or credit payment
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label>Sale Date *</Label>
                                <Input
                                    type="date"
                                    value={formData.sale_date}
                                    onChange={(e) => setFormData({ ...formData, sale_date: e.target.value })}
                                    required
                                />
                            </div>
                            <div className="space-y-2">
                                <Label>Customer (Optional)</Label>
                                <Select
                                    value={formData.customer_id}
                                    onValueChange={(value) => setFormData({ ...formData, customer_id: value })}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="Walk-in customer" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {customers.map((customer) => (
                                            <SelectItem key={customer.id} value={customer.id.toString()}>
                                                {customer.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        {/* Items */}
                        <div className="space-y-3">
                            <div className="flex items-center justify-between">
                                <Label>Sale Items *</Label>
                                <Button type="button" variant="outline" size="sm" onClick={addItem}>
                                    <Plus className="h-4 w-4 mr-1" />
                                    Add Item
                                </Button>
                            </div>

                            <div className="border rounded-lg overflow-hidden">
                                <table className="w-full text-sm">
                                    <thead className="bg-muted/50">
                                        <tr>
                                            <th className="text-left py-2 px-3 font-medium">Product</th>
                                            <th className="text-center py-2 px-3 font-medium w-20">Stock</th>
                                            <th className="text-center py-2 px-3 font-medium w-20">Qty</th>
                                            <th className="text-right py-2 px-3 font-medium w-28">Price</th>
                                            <th className="text-right py-2 px-3 font-medium w-28">Total</th>
                                            <th className="w-10"></th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {items.map((item) => (
                                            <tr key={item.id} className="border-t">
                                                <td className="py-2 px-3">
                                                    <Select
                                                        value={item.product_id}
                                                        onValueChange={(value) => updateProduct(item.id, value)}
                                                    >
                                                        <SelectTrigger className="h-9">
                                                            <SelectValue placeholder="Select product" />
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                            {products.map((product) => (
                                                                <SelectItem key={product.id} value={product.id.toString()}>
                                                                    {product.name} ({product.product_code})
                                                                </SelectItem>
                                                            ))}
                                                        </SelectContent>
                                                    </Select>
                                                </td>
                                                <td className="py-2 px-3 text-center">
                                                    <span
                                                        className={cn(
                                                            "text-sm font-medium",
                                                            item.stock_available < item.quantity
                                                                ? "text-destructive"
                                                                : "text-muted-foreground"
                                                        )}
                                                    >
                                                        {item.stock_available}
                                                    </span>
                                                </td>
                                                <td className="py-2 px-3">
                                                    <Input
                                                        type="number"
                                                        min={1}
                                                        value={item.quantity}
                                                        onChange={(e) => updateQty(item.id, parseInt(e.target.value) || 1)}
                                                        className="h-9 text-center"
                                                    />
                                                </td>
                                                <td className="py-2 px-3">
                                                    <Input
                                                        type="number"
                                                        step="0.01"
                                                        min={0}
                                                        value={item.unit_price || ""}
                                                        onChange={(e) => updatePrice(item.id, parseFloat(e.target.value) || 0)}
                                                        className="h-9 text-right"
                                                        placeholder="0.00"
                                                    />
                                                </td>
                                                <td className="py-2 px-3 text-right font-mono font-medium">
                                                    Rs. {item.total.toFixed(2)}
                                                </td>
                                                <td className="py-2 px-3">
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="icon"
                                                        className="h-8 w-8 text-destructive"
                                                        onClick={() => removeItem(item.id)}
                                                    >
                                                        <Trash2 className="h-4 w-4" />
                                                    </Button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label>Payment Method *</Label>
                                <Select
                                    value={formData.payment_method}
                                    onValueChange={(value) =>
                                        setFormData({
                                            ...formData,
                                            payment_method: value,
                                            payment_status: value === "cash" ? "paid" : formData.payment_status,
                                        })
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="cash">Cash</SelectItem>
                                        <SelectItem value="credit">Credit</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            {formData.payment_method === "credit" && (
                                <div className="space-y-2">
                                    <Label>Payment Status</Label>
                                    <Select
                                        value={formData.payment_status}
                                        onValueChange={(value) => setFormData({ ...formData, payment_status: value })}
                                    >
                                        <SelectTrigger>
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="paid">Paid</SelectItem>
                                            <SelectItem value="pending">Pending</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            )}
                        </div>

                        <div className="space-y-2">
                            <Label>Notes</Label>
                            <Textarea
                                placeholder="Additional notes..."
                                value={formData.notes}
                                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                                rows={2}
                            />
                        </div>

                        <div className="border-t pt-4">
                            <div className="flex justify-between text-lg font-bold">
                                <span>Total Amount:</span>
                                <span className="text-primary">Rs. {totalAmount.toFixed(2)}</span>
                            </div>
                        </div>

                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                                Cancel
                            </Button>
                            <Button type="submit" disabled={isSaving}>
                                {isSaving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                                <DollarSign className="h-4 w-4 mr-2" />
                                Record Sale
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}
