import { useState } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Plus, Search, Edit2, Phone, Mail, MapPin, Receipt } from "lucide-react";

interface Customer {
  id: string;
  name: string;
  contactPerson: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  totalPurchases: number;
  outstandingDue: number;
}

const mockCustomers: Customer[] = [
  {
    id: "1",
    name: "Retail Mart Pvt Ltd",
    contactPerson: "Suresh Patel",
    phone: "+91 98765 11111",
    email: "suresh@retailmart.in",
    address: "MG Road, Shop 45",
    city: "Mumbai",
    totalPurchases: 450000,
    outstandingDue: 12500,
  },
  {
    id: "2",
    name: "Home Essentials",
    contactPerson: "Neha Sharma",
    phone: "+91 87654 22222",
    email: "neha@homeessentials.com",
    address: "Market Complex, Unit 12",
    city: "Delhi",
    totalPurchases: 280000,
    outstandingDue: 0,
  },
  {
    id: "3",
    name: "Kitchen World",
    contactPerson: "Ravi Gupta",
    phone: "+91 76543 33333",
    email: "ravi@kitchenworld.in",
    address: "Commercial Hub, Floor 2",
    city: "Bangalore",
    totalPurchases: 620000,
    outstandingDue: 45000,
  },
];

export default function Customers() {
  const [searchQuery, setSearchQuery] = useState("");
  const [isAddOpen, setIsAddOpen] = useState(false);

  const filteredCustomers = mockCustomers.filter(
    (customer) =>
      customer.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      customer.contactPerson.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <AppLayout title="Customers" subtitle="Manage your customers">
      {/* Action Bar */}
      <div className="flex flex-col md:flex-row gap-4 mb-6">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search customers..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Add Customer
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Add New Customer</DialogTitle>
            </DialogHeader>
            <form className="grid grid-cols-2 gap-4 mt-4">
              <div className="space-y-2">
                <Label>Company Name *</Label>
                <Input placeholder="e.g. Retail Mart Pvt Ltd" />
              </div>
              <div className="space-y-2">
                <Label>Contact Person</Label>
                <Input placeholder="e.g. Suresh Patel" />
              </div>
              <div className="space-y-2">
                <Label>Email</Label>
                <Input type="email" placeholder="email@example.com" />
              </div>
              <div className="space-y-2">
                <Label>Phone Number</Label>
                <Input placeholder="+91 98765 43210" />
              </div>
              <div className="col-span-2 space-y-2">
                <Label>Address</Label>
                <Input placeholder="Full address" />
              </div>
              <div className="space-y-2">
                <Label>City</Label>
                <Input placeholder="City name" />
              </div>
              <div className="col-span-2 flex justify-end gap-2 mt-4">
                <Button variant="outline" onClick={() => setIsAddOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">Save Customer</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Customers Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredCustomers.map((customer) => (
          <div
            key={customer.id}
            className="stat-card hover:border-primary/30 transition-colors"
          >
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="font-semibold text-foreground text-lg">
                  {customer.name}
                </h3>
                <p className="text-sm text-muted-foreground">
                  {customer.contactPerson}
                </p>
              </div>
            </div>

            <div className="space-y-3 mb-4">
              <div className="flex items-center gap-2 text-sm">
                <Phone className="h-4 w-4 text-muted-foreground" />
                <span>{customer.phone}</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Mail className="h-4 w-4 text-muted-foreground" />
                <span className="text-primary">{customer.email}</span>
              </div>
              <div className="flex items-start gap-2 text-sm">
                <MapPin className="h-4 w-4 text-muted-foreground mt-0.5" />
                <span className="text-muted-foreground">
                  {customer.address}, {customer.city}
                </span>
              </div>
            </div>

            <div className="p-3 rounded-lg bg-muted/50 mb-4">
              <div className="flex justify-between text-sm mb-2">
                <span className="text-muted-foreground">Total Purchases</span>
                <span className="font-semibold">
                  Rs. {customer.totalPurchases.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Outstanding Due</span>
                <span
                  className={
                    customer.outstandingDue > 0
                      ? "font-semibold text-destructive"
                      : "font-semibold text-success"
                  }
                >
                  Rs. {customer.outstandingDue.toLocaleString()}
                </span>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm">
                <Receipt className="h-4 w-4 mr-2" />
                View Invoices
              </Button>
              <Button variant="ghost" size="sm">
                <Edit2 className="h-4 w-4 mr-2" />
                Edit
              </Button>
            </div>
          </div>
        ))}
      </div>
    </AppLayout>
  );
}
