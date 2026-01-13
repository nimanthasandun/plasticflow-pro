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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus, Trash2, Printer, Save, Search } from "lucide-react";
import { cn } from "@/lib/utils";

interface InvoiceItem {
  id: string;
  productId: string;
  productName: string;
  qty: number;
  unitPrice: number;
  total: number;
  stockAvailable: number;
}

const mockProducts = [
  { id: "1", name: "Baby Plate Red", stock: 450, price: 45 },
  { id: "2", name: "500ml Container Lid", stock: 820, price: 12 },
  { id: "3", name: "Blue Bottle Cap", stock: 1200, price: 8 },
  { id: "4", name: "Storage Box Large", stock: 85, price: 180 },
];

const mockCustomers = [
  { id: "1", name: "Retail Mart Pvt Ltd" },
  { id: "2", name: "Home Essentials" },
  { id: "3", name: "Kitchen World" },
];

const recentInvoices = [
  {
    id: "1",
    invoiceNo: "INV-2024-0089",
    date: "2024-01-13",
    customer: "Retail Mart Pvt Ltd",
    total: 12500,
    status: "paid",
  },
  {
    id: "2",
    invoiceNo: "INV-2024-0088",
    date: "2024-01-12",
    customer: "Kitchen World",
    total: 45000,
    status: "pending",
  },
  {
    id: "3",
    invoiceNo: "INV-2024-0087",
    date: "2024-01-12",
    customer: "Home Essentials",
    total: 8200,
    status: "paid",
  },
];

export default function Sales() {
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
  const [stickerCost, setStickerCost] = useState(0);
  const [polytheneCost, setPolytheneCost] = useState(0);
  const [otherCost, setOtherCost] = useState(0);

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
    const product = mockProducts.find((p) => p.id === productId);
    setItems(
      items.map((item) =>
        item.id === id
          ? {
            ...item,
            productId,
            productName: product?.name || "",
            unitPrice: product?.price || 0,
            stockAvailable: product?.stock || 0,
            total: (product?.price || 0) * item.qty,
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

  const subtotal = items.reduce((sum, item) => sum + item.total, 0);
  const additionalCosts = stickerCost + polytheneCost + otherCost;
  const grandTotal = subtotal + additionalCosts;

  return (
    <AppLayout
      title="Sales & Invoice"
      subtitle="Create invoices and manage sales"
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
                    <Label>Invoice Date</Label>
                    <Input
                      type="date"
                      defaultValue={new Date().toISOString().split("T")[0]}
                    />
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <Label>Customer</Label>
                    <Select>
                      <SelectTrigger>
                        <SelectValue placeholder="Select customer" />
                      </SelectTrigger>
                      <SelectContent>
                        {mockCustomers.map((customer) => (
                          <SelectItem key={customer.id} value={customer.id}>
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
                                  <SelectValue placeholder="Select product" />
                                </SelectTrigger>
                                <SelectContent>
                                  {mockProducts.map((product) => (
                                    <SelectItem
                                      key={product.id}
                                      value={product.id}
                                    >
                                      {product.name}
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
                            <td className="py-2 px-3 text-right font-mono">
                              Rs. {item.unitPrice.toFixed(2)}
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

                {/* Additional Costs */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label>Sticker Cost</Label>
                    <Input
                      type="number"
                      value={stickerCost}
                      onChange={(e) =>
                        setStickerCost(parseFloat(e.target.value) || 0)
                      }
                      className="text-right"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Polythene Cost</Label>
                    <Input
                      type="number"
                      value={polytheneCost}
                      onChange={(e) =>
                        setPolytheneCost(parseFloat(e.target.value) || 0)
                      }
                      className="text-right"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Other Cost</Label>
                    <Input
                      type="number"
                      value={otherCost}
                      onChange={(e) =>
                        setOtherCost(parseFloat(e.target.value) || 0)
                      }
                      className="text-right"
                    />
                  </div>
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
                    <span>Grand Total</span>
                    <span className="font-mono text-primary">
                      Rs. {grandTotal.toFixed(2)}
                    </span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex justify-end gap-2">
                  <Button variant="outline">
                    <Printer className="h-4 w-4 mr-2" />
                    Print Invoice
                  </Button>
                  <Button>
                    <Save className="h-4 w-4 mr-2" />
                    Save Invoice
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>

        {/* Recent Invoices */}
        <div>
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Recent Invoices</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {recentInvoices.map((invoice) => (
                <div
                  key={invoice.id}
                  className="p-4 rounded-lg bg-muted/50 border border-border"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-mono text-sm font-medium text-primary">
                      {invoice.invoiceNo}
                    </span>
                    <span
                      className={cn(
                        "status-badge",
                        invoice.status === "paid"
                          ? "status-badge-success"
                          : "status-badge-warning"
                      )}
                    >
                      {invoice.status === "paid" ? "Paid" : "Pending"}
                    </span>
                  </div>
                  <p className="font-medium mb-1">{invoice.customer}</p>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">{invoice.date}</span>
                    <span className="font-semibold">
                      Rs. {invoice.total.toLocaleString()}
                    </span>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </AppLayout>
  );
}
