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
import { Plus, Search, Edit2, Phone, Mail, MapPin } from "lucide-react";
import { cn } from "@/lib/utils";

interface Supplier {
  id: string;
  name: string;
  contactPerson: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  status: "active" | "inactive";
}

const mockSuppliers: Supplier[] = [
  {
    id: "1",
    name: "Plastics India Ltd",
    contactPerson: "Raj Kumar",
    phone: "+91 98765 43210",
    email: "raj@plasticsindia.com",
    address: "Industrial Area Phase 2, Plot 45",
    city: "Mumbai",
    status: "active",
  },
  {
    id: "2",
    name: "Polymer World",
    contactPerson: "Amit Shah",
    phone: "+91 87654 32109",
    email: "amit@polymerworld.in",
    address: "MIDC Sector 5, Building 12",
    city: "Pune",
    status: "active",
  },
  {
    id: "3",
    name: "Color Masters",
    contactPerson: "Priya Sharma",
    phone: "+91 76543 21098",
    email: "priya@colormasters.com",
    address: "Chemical Hub, Tower B",
    city: "Ahmedabad",
    status: "active",
  },
  {
    id: "4",
    name: "Pack Solutions",
    contactPerson: "Vikram Patel",
    phone: "+91 65432 10987",
    email: "vikram@packsolutions.in",
    address: "Packaging Complex, Unit 8",
    city: "Surat",
    status: "inactive",
  },
];

export default function Suppliers() {
  const [searchQuery, setSearchQuery] = useState("");
  const [isAddOpen, setIsAddOpen] = useState(false);

  const filteredSuppliers = mockSuppliers.filter(
    (supplier) =>
      supplier.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      supplier.contactPerson.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <AppLayout title="Suppliers" subtitle="Manage your raw material suppliers">
      {/* Action Bar */}
      <div className="flex flex-col md:flex-row gap-4 mb-6">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search suppliers..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Add Supplier
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Add New Supplier</DialogTitle>
            </DialogHeader>
            <form className="grid grid-cols-2 gap-4 mt-4">
              <div className="space-y-2">
                <Label>Company Name *</Label>
                <Input placeholder="e.g. Plastics India Ltd" />
              </div>
              <div className="space-y-2">
                <Label>Contact Person</Label>
                <Input placeholder="e.g. Raj Kumar" />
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
              <div className="space-y-2">
                <Label>Status</Label>
                <Select defaultValue="active">
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="col-span-2 flex justify-end gap-2 mt-4">
                <Button variant="outline" onClick={() => setIsAddOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">Save Supplier</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Suppliers Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredSuppliers.map((supplier) => (
          <div
            key={supplier.id}
            className="stat-card hover:border-primary/30 transition-colors"
          >
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="font-semibold text-foreground text-lg">
                  {supplier.name}
                </h3>
                <p className="text-sm text-muted-foreground">
                  {supplier.contactPerson}
                </p>
              </div>
              <span
                className={cn(
                  "status-badge",
                  supplier.status === "active"
                    ? "status-badge-success"
                    : "status-badge-danger"
                )}
              >
                {supplier.status === "active" ? "Active" : "Inactive"}
              </span>
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm">
                <Phone className="h-4 w-4 text-muted-foreground" />
                <span>{supplier.phone}</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Mail className="h-4 w-4 text-muted-foreground" />
                <span className="text-primary">{supplier.email}</span>
              </div>
              <div className="flex items-start gap-2 text-sm">
                <MapPin className="h-4 w-4 text-muted-foreground mt-0.5" />
                <span className="text-muted-foreground">
                  {supplier.address}, {supplier.city}
                </span>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-border flex justify-end">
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
