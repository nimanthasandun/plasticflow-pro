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
import { Plus, Trash2, Printer, Save, Loader2, Banknote, CreditCard } from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

interface InvoiceItem {
  id: string;
  productId: string;
  productName: string;
  qty: number;
  unitPrice: number;
  total: number;
  stockAvailable: number;
}

interface Customer {
  id: number;
  name: string;
  contact_person: string;
  phone: string;
  email: string;
}

interface Product {
  id: number;
  product_code: string;
  name: string;
  available_stock: number;
}

const API_URL = "http://localhost:5000/api";

export default function Sales() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const [items, setItems] = useState<InvoiceItem[]>([
    {
      id: "1",
      productId: "",
      productName: "",
      qty: 1,
      unitPrice: 0,
      total: 0,
      stockAvailable: 0,
    },
  ]);
  const [invoiceDate, setInvoiceDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [selectedCustomer, setSelectedCustomer] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [paymentStatus, setPaymentStatus] = useState("paid");
  const [otherCost, setOtherCost] = useState(0);

  useEffect(() => {
    fetchCustomers();
    fetchProducts();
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
      toast({
        title: "Error",
        description: "Unable to fetch customers",
        variant: "destructive",
      });
    }
  };

  const fetchProducts = async () => {
    setIsLoading(true);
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
      toast({
        title: "Error",
        description: "Unable to fetch products",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const addItem = () => {
    setItems([
      ...items,
      {
        id: Date.now().toString(),
        productId: "",
        productName: "",
        qty: 1,
        unitPrice: 0,
        total: 0,
        stockAvailable: 0,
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
            productId,
            productName: product?.name || "",
            unitPrice: 0, // Price can be entered manually
            stockAvailable: product?.available_stock || 0,
            total: 0 * item.qty,
          }
          : item
      )
    );
  };

  const updateQty = (id: string, qty: number) => {
    setItems(
      items.map((item) =>
        item.id === id
          ? { ...item, qty, total: item.unitPrice * qty }
          : item
      )
    );
  };

  const updatePrice = (id: string, price: number) => {
    setItems(
      items.map((item) =>
        item.id === id
          ? { ...item, unitPrice: price, total: price * item.qty }
          : item
      )
    );
  };

  const subtotal = items.reduce((sum, item) => sum + item.total, 0);
  const additionalCosts = otherCost;
  const grandTotal = subtotal + additionalCosts;

  const handleSaveInvoice = async () => {
    // Validation
    if (!selectedCustomer) {
      toast({
        title: "Validation Error",
        description: "Please select a customer",
        variant: "destructive",
      });
      return;
    }

    const validItems = items.filter((item) => item.productId && item.qty > 0);
    if (validItems.length === 0) {
      toast({
        title: "Validation Error",
        description: "Please add at least one product",
        variant: "destructive",
      });
      return;
    }

    // Check stock availability
    const insufficientStock = validItems.find(
      (item) => item.qty > item.stockAvailable
    );
    if (insufficientStock) {
      toast({
        title: "Stock Error",
        description: `Insufficient stock for ${insufficientStock.productName}`,
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);

    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_URL}/sales`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          sale_date: invoiceDate,
          customer_id: parseInt(selectedCustomer),
          payment_method: paymentMethod,
          payment_status: paymentStatus,
          discount_amount: 0,
          tax_amount: otherCost, // Using other cost as tax/additional charges
          items: validItems.map((item) => ({
            product_id: parseInt(item.productId),
            quantity: item.qty,
            unit_price: item.unitPrice,
          })),
        }),
      });

      const data = await response.json();

      if (data.success) {
        toast({
          title: "Success",
          description: `Invoice ${data.data.invoice_number} created successfully!`,
        });

        // Reset form
        setItems([
          {
            id: "1",
            productId: "",
            productName: "",
            qty: 1,
            unitPrice: 0,
            total: 0,
            stockAvailable: 0,
          },
        ]);
        setSelectedCustomer("");
        setPaymentMethod("cash");
        setPaymentStatus("paid");
        setOtherCost(0);
        setInvoiceDate(new Date().toISOString().split("T")[0]);

        // Refresh products to show updated stock
        fetchProducts();
      } else {
        toast({
          title: "Error",
          description: data.message || "Failed to create invoice",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Create invoice error:", error);
      toast({
        title: "Error",
        description: "Unable to create invoice. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AppLayout
      title="Sales & Invoice"
      subtitle="Create invoices for customers"
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Invoice Form */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>New Invoice</CardTitle>
                <span className="font-mono text-sm text-muted-foreground">
                  INV-2024-0090
                </span>
              </div>
            </CardHeader>
            <CardContent>
              <form className="space-y-6">
                {/* Header */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label>Invoice Date *</Label>
                    <Input
                      type="date"
                      value={invoiceDate}
                      onChange={(e) => setInvoiceDate(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <Label>Customer *</Label>
                    <Select
                      value={selectedCustomer}
                      onValueChange={setSelectedCustomer}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select customer from partners" />
                      </SelectTrigger>
                      <SelectContent>
                        {customers.map((customer) => (
                          <SelectItem key={customer.id} value={customer.id.toString()}>
                            {customer.name}
                            {customer.contact_person && ` - ${customer.contact_person}`}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground">
                      Customers from Business Partners list
                    </p>
                  </div>
                </div>

                {/* Items */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Label>Invoice Items</Label>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={addItem}
                    >
                      <Plus className="h-4 w-4 mr-1" />
                      Add Item
                    </Button>
                  </div>

                  {isLoading ? (
                    <div className="flex justify-center py-8">
                      <Loader2 className="h-8 w-8 animate-spin text-primary" />
                    </div>
                  ) : (
                    <div className="border rounded-lg overflow-hidden">
                      <table className="w-full text-sm">
                        <thead className="bg-muted/50">
                          <tr>
                            <th className="text-left py-2 px-3 font-medium">
                              Product
                            </th>
                            <th className="text-center py-2 px-3 font-medium w-24">
                              Stock
                            </th>
                            <th className="text-center py-2 px-3 font-medium w-24">
                              Qty
                            </th>
                            <th className="text-right py-2 px-3 font-medium w-28">
                              Price
                            </th>
                            <th className="text-right py-2 px-3 font-medium w-28">
                              Total
                            </th>
                            <th className="w-10"></th>
                          </tr>
                        </thead>
                        <tbody>
                          {items.map((item) => (
                            <tr key={item.id} className="border-t">
                              <td className="py-2 px-3">
                                <Select
                                  value={item.productId}
                                  onValueChange={(value) =>
                                    updateProduct(item.id, value)
                                  }
                                >
                                  <SelectTrigger className="h-9">
                                    <SelectValue placeholder="Select from production output" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {products.map((product) => (
                                      <SelectItem
                                        key={product.id}
                                        value={product.id.toString()}
                                      >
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
                                    item.stockAvailable < item.qty
                                      ? "text-destructive"
                                      : "text-muted-foreground"
                                  )}
                                >
                                  {item.stockAvailable}
                                </span>
                              </td>
                              <td className="py-2 px-3">
                                <Input
                                  type="number"
                                  min={1}
                                  value={item.qty}
                                  onChange={(e) =>
                                    updateQty(item.id, parseInt(e.target.value) || 1)
                                  }
                                  className="h-9 text-center"
                                />
                              </td>
                              <td className="py-2 px-3">
                                <Input
                                  type="number"
                                  step="0.01"
                                  min={0}
                                  value={item.unitPrice || ""}
                                  onChange={(e) =>
                                    updatePrice(item.id, parseFloat(e.target.value) || 0)
                                  }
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
                  )}
                </div>

                {/* Additional Costs */}
                <div className="space-y-2">
                  <Label>Other Cost (Optional)</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={otherCost || ""}
                    onChange={(e) =>
                      setOtherCost(parseFloat(e.target.value) || 0)
                    }
                    className="text-right max-w-xs"
                    placeholder="0.00"
                  />
                </div>

                {/* Payment Information */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Payment Method *</Label>
                    <Select
                      value={paymentMethod}
                      onValueChange={(value) => {
                        setPaymentMethod(value);
                        if (value === "cash") {
                          setPaymentStatus("paid");
                        }
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="cash">
                          <div className="flex items-center gap-2">
                            <Banknote className="h-4 w-4" />
                            Cash
                          </div>
                        </SelectItem>
                        <SelectItem value="credit">
                          <div className="flex items-center gap-2">
                            <CreditCard className="h-4 w-4" />
                            Credit
                          </div>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  {paymentMethod === "credit" && (
                    <div className="space-y-2">
                      <Label>Payment Status</Label>
                      <Select
                        value={paymentStatus}
                        onValueChange={setPaymentStatus}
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

                {/* Totals */}
                <div className="border-t pt-4 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span className="font-mono">Rs. {subtotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">
                      Additional Costs
                    </span>
                    <span className="font-mono">
                      Rs. {additionalCosts.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between text-lg font-bold border-t pt-2">
                    <div className="flex items-center gap-2">
                      <span>Grand Total</span>
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium",
                          paymentMethod === "cash"
                            ? "bg-success/10 text-success"
                            : "bg-primary/10 text-primary"
                        )}
                      >
                        {paymentMethod === "cash" ? (
                          <Banknote className="h-3 w-3" />
                        ) : (
                          <CreditCard className="h-3 w-3" />
                        )}
                        {paymentMethod.toUpperCase()}
                      </span>
                    </div>
                    <span className="font-mono text-primary">
                      Rs. {grandTotal.toFixed(2)}
                    </span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline">
                    <Printer className="h-4 w-4 mr-2" />
                    Print Invoice
                  </Button>
                  <Button type="button" onClick={handleSaveInvoice} disabled={isLoading}>
                    {isLoading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                    <Save className="h-4 w-4 mr-2" />
                    Save Invoice
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>

        {/* Summary Info */}
        <div>
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Quick Info</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="p-4 rounded-lg bg-muted/50">
                <p className="text-sm text-muted-foreground mb-1">Total Customers</p>
                <p className="text-2xl font-bold">{customers.length}</p>
              </div>
              <div className="p-4 rounded-lg bg-muted/50">
                <p className="text-sm text-muted-foreground mb-1">Available Products</p>
                <p className="text-2xl font-bold">{products.length}</p>
              </div>
              <div className="p-4 rounded-lg bg-muted/50">
                <p className="text-sm text-muted-foreground mb-1">Total Stock</p>
                <p className="text-2xl font-bold">
                  {products.reduce((sum, p) => sum + p.available_stock, 0)}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </AppLayout>
  );
}
