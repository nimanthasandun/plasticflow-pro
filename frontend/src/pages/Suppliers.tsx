import { useState, useEffect } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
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
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { Plus, Search, Edit2, Phone, Mail, MapPin, Loader2, Building2, Users, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

interface Partner {
  id: number;
  name: string;
  contact_person: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  is_supplier: boolean;
  is_customer: boolean;
  supplier_status: "active" | "inactive";
  customer_status: "active" | "inactive";
}

const API_URL = "http://localhost:5000/api";

export default function Suppliers() {
  const [partners, setPartners] = useState<Partner[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState<string>("all");
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [selectedPartner, setSelectedPartner] = useState<Partner | null>(null);
  const { toast } = useToast();

  // Form state
  const [formData, setFormData] = useState({
    name: "",
    contact_person: "",
    phone: "",
    email: "",
    address: "",
    city: "",
    is_supplier: false,
    is_customer: false,
    supplier_status: "active" as "active" | "inactive",
    customer_status: "active" as "active" | "inactive",
  });

  // Fetch partners
  const fetchPartners = async () => {
    setIsLoading(true);
    try {
      const token = localStorage.getItem("token");
      let url = `${API_URL}/partners`;

      if (filterType !== "all") {
        url += `?type=${filterType}`;
      }

      const response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (data.success) {
        setPartners(data.data);
      } else {
        toast({
          title: "Error",
          description: data.message || "Failed to fetch partners",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Fetch partners error:", error);
      toast({
        title: "Error",
        description: "Unable to fetch business partners",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchPartners();
  }, [filterType]);

  // Create partner
  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_URL}/partners`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (data.success) {
        toast({
          title: "Success",
          description: "Business partner created successfully",
        });
        setIsAddOpen(false);
        resetForm();
        fetchPartners();
      } else {
        toast({
          title: "Error",
          description: data.message || "Failed to create partner",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Create partner error:", error);
      toast({
        title: "Error",
        description: "Unable to create business partner",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  // Update partner
  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPartner) return;

    setIsSaving(true);

    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_URL}/partners/${selectedPartner.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (data.success) {
        toast({
          title: "Success",
          description: "Business partner updated successfully",
        });
        setIsEditOpen(false);
        resetForm();
        fetchPartners();
      } else {
        toast({
          title: "Error",
          description: data.message || "Failed to update partner",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Update partner error:", error);
      toast({
        title: "Error",
        description: "Unable to update business partner",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  // Reset form
  const resetForm = () => {
    setFormData({
      name: "",
      contact_person: "",
      phone: "",
      email: "",
      address: "",
      city: "",
      is_supplier: false,
      is_customer: false,
      supplier_status: "active",
      customer_status: "active",
    });
    setSelectedPartner(null);
  };

  // Open edit dialog
  const handleEdit = (partner: Partner) => {
    setSelectedPartner(partner);
    setFormData({
      name: partner.name,
      contact_person: partner.contact_person || "",
      phone: partner.phone || "",
      email: partner.email || "",
      address: partner.address || "",
      city: partner.city || "",
      is_supplier: partner.is_supplier,
      is_customer: partner.is_customer,
      supplier_status: partner.supplier_status || "active",
      customer_status: partner.customer_status || "active",
    });
    setIsEditOpen(true);
  };

  // Filter partners
  const filteredPartners = partners.filter(
    (partner) =>
      partner.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (partner.contact_person && partner.contact_person.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (partner.email && partner.email.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  // Get partner type label
  const getPartnerTypeLabel = (partner: Partner) => {
    if (partner.is_supplier && partner.is_customer) {
      return "Supplier & Customer";
    } else if (partner.is_supplier) {
      return "Supplier";
    } else if (partner.is_customer) {
      return "Customer";
    }
    return "Unknown";
  };

  // Get partner type color
  const getPartnerTypeColor = (partner: Partner) => {
    if (partner.is_supplier && partner.is_customer) {
      return "bg-purple-100 text-purple-700 border-purple-200";
    } else if (partner.is_supplier) {
      return "bg-blue-100 text-blue-700 border-blue-200";
    } else if (partner.is_customer) {
      return "bg-green-100 text-green-700 border-green-200";
    }
    return "bg-gray-100 text-gray-700 border-gray-200";
  };

  return (
    <AppLayout title="Business Partners" subtitle="Manage suppliers, customers, and business partners">
      {/* Action Bar */}
      <div className="flex flex-col md:flex-row gap-4 mb-6">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search partners..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>

        <Tabs value={filterType} onValueChange={setFilterType} className="w-auto">
          <TabsList>
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="supplier">Suppliers</TabsTrigger>
            <TabsTrigger value="customer">Customers</TabsTrigger>
            <TabsTrigger value="both">Both</TabsTrigger>
          </TabsList>
        </Tabs>

        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger asChild>
            <Button onClick={resetForm}>
              <Plus className="h-4 w-4 mr-2" />
              Add Partner
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Add New Business Partner</DialogTitle>
              <DialogDescription>
                Create a new supplier, customer, or business partner record
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreate} className="space-y-6 mt-4">
              {/* Basic Information */}
              <div>
                <h3 className="text-sm font-medium mb-3">Basic Information</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Company Name *</Label>
                    <Input
                      placeholder="e.g. ABC Industries Ltd"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Contact Person</Label>
                    <Input
                      placeholder="e.g. John Doe"
                      value={formData.contact_person}
                      onChange={(e) => setFormData({ ...formData, contact_person: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Email</Label>
                    <Input
                      type="email"
                      placeholder="email@example.com"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Phone Number</Label>
                    <Input
                      placeholder="+94 771234567"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    />
                  </div>
                  <div className="col-span-2 space-y-2">
                    <Label>Address</Label>
                    <Input
                      placeholder="Full address"
                      value={formData.address}
                      onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>City</Label>
                    <Input
                      placeholder="City name"
                      value={formData.city}
                      onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              {/* Partner Type */}
              <div>
                <h3 className="text-sm font-medium mb-3">Partner Type *</h3>
                <div className="flex gap-6">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="is_supplier"
                      checked={formData.is_supplier}
                      onCheckedChange={(checked) =>
                        setFormData({ ...formData, is_supplier: checked as boolean })
                      }
                    />
                    <label htmlFor="is_supplier" className="text-sm font-medium cursor-pointer">
                      Supplier
                    </label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="is_customer"
                      checked={formData.is_customer}
                      onCheckedChange={(checked) =>
                        setFormData({ ...formData, is_customer: checked as boolean })
                      }
                    />
                    <label htmlFor="is_customer" className="text-sm font-medium cursor-pointer">
                      Customer
                    </label>
                  </div>
                </div>
              </div>

              {/* Supplier Details */}
              {formData.is_supplier && (
                <div>
                  <h3 className="text-sm font-medium mb-3">Supplier Details</h3>
                  <div className="space-y-2">
                    <Label>Supplier Status</Label>
                    <Select
                      value={formData.supplier_status}
                      onValueChange={(value: "active" | "inactive") =>
                        setFormData({ ...formData, supplier_status: value })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="active">Active</SelectItem>
                        <SelectItem value="inactive">Inactive</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              )}

              {/* Customer Details */}
              {formData.is_customer && (
                <div>
                  <h3 className="text-sm font-medium mb-3">Customer Details</h3>
                  <div className="space-y-2">
                    <Label>Customer Status</Label>
                    <Select
                      value={formData.customer_status}
                      onValueChange={(value: "active" | "inactive") =>
                        setFormData({ ...formData, customer_status: value })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="active">Active</SelectItem>
                        <SelectItem value="inactive">Inactive</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              )}

              {/* Form Actions */}
              <div className="flex justify-end gap-2 pt-4 border-t">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsAddOpen(false)}
                  disabled={isSaving}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isSaving}>
                  {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Create Partner
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Edit Dialog */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Business Partner</DialogTitle>
            <DialogDescription>
              Update business partner information and settings
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleUpdate} className="space-y-6 mt-4">
            {/* Basic Information */}
            <div>
              <h3 className="text-sm font-medium mb-3">Basic Information</h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Company Name *</Label>
                  <Input
                    placeholder="e.g. ABC Industries Ltd"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label>Contact Person</Label>
                  <Input
                    placeholder="e.g. John Doe"
                    value={formData.contact_person}
                    onChange={(e) => setFormData({ ...formData, contact_person: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Email</Label>
                  <Input
                    type="email"
                    placeholder="email@example.com"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Phone Number</Label>
                  <Input
                    placeholder="+94 771234567"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  />
                </div>
                <div className="col-span-2 space-y-2">
                  <Label>Address</Label>
                  <Input
                    placeholder="Full address"
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>City</Label>
                  <Input
                    placeholder="City name"
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                  />
                </div>
              </div>
            </div>

            {/* Partner Type */}
            <div>
              <h3 className="text-sm font-medium mb-3">Partner Type *</h3>
              <div className="flex gap-6">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="is_supplier_edit"
                    checked={formData.is_supplier}
                    onCheckedChange={(checked) =>
                      setFormData({ ...formData, is_supplier: checked as boolean })
                    }
                  />
                  <label htmlFor="is_supplier_edit" className="text-sm font-medium cursor-pointer">
                    Supplier
                  </label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="is_customer_edit"
                    checked={formData.is_customer}
                    onCheckedChange={(checked) =>
                      setFormData({ ...formData, is_customer: checked as boolean })
                    }
                  />
                  <label htmlFor="is_customer_edit" className="text-sm font-medium cursor-pointer">
                    Customer
                  </label>
                </div>
              </div>
            </div>

            {/* Supplier Details */}
            {formData.is_supplier && (
              <div>
                <h3 className="text-sm font-medium mb-3">Supplier Details</h3>
                <div className="space-y-2">
                  <Label>Supplier Status</Label>
                  <Select
                    value={formData.supplier_status}
                    onValueChange={(value: "active" | "inactive") =>
                      setFormData({ ...formData, supplier_status: value })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="inactive">Inactive</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}

            {/* Customer Details */}
            {formData.is_customer && (
              <div>
                <h3 className="text-sm font-medium mb-3">Customer Details</h3>
                <div className="space-y-2">
                  <Label>Customer Status</Label>
                  <Select
                    value={formData.customer_status}
                    onValueChange={(value: "active" | "inactive") =>
                      setFormData({ ...formData, customer_status: value })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="inactive">Inactive</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}

            {/* Form Actions */}
            <div className="flex justify-end gap-2 pt-4 border-t">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsEditOpen(false)}
                disabled={isSaving}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSaving}>
                {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Update Partner
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Loading State */}
      {isLoading && (
        <div className="flex justify-center items-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      )}

      {/* Partners Grid */}
      {!isLoading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPartners.map((partner) => (
            <div
              key={partner.id}
              className="stat-card hover:border-primary/30 transition-colors"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <h3 className="font-semibold text-foreground text-lg mb-1">
                    {partner.name}
                  </h3>
                  <p className="text-sm text-muted-foreground mb-2">
                    {partner.contact_person}
                  </p>
                  <span
                    className={cn(
                      "inline-block px-2 py-1 text-xs font-medium rounded-md border",
                      getPartnerTypeColor(partner)
                    )}
                  >
                    {getPartnerTypeLabel(partner)}
                  </span>
                </div>
                <div className="flex flex-col gap-1">
                  {partner.is_supplier && (
                    <span
                      className={cn(
                        "status-badge text-xs",
                        partner.supplier_status === "active"
                          ? "status-badge-success"
                          : "status-badge-danger"
                      )}
                    >
                      S: {partner.supplier_status}
                    </span>
                  )}
                  {partner.is_customer && (
                    <span
                      className={cn(
                        "status-badge text-xs",
                        partner.customer_status === "active"
                          ? "status-badge-success"
                          : "status-badge-danger"
                      )}
                    >
                      C: {partner.customer_status}
                    </span>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                {partner.phone && (
                  <div className="flex items-center gap-2 text-sm">
                    <Phone className="h-4 w-4 text-muted-foreground" />
                    <span>{partner.phone}</span>
                  </div>
                )}
                {partner.email && (
                  <div className="flex items-center gap-2 text-sm">
                    <Mail className="h-4 w-4 text-muted-foreground" />
                    <span className="text-primary truncate">{partner.email}</span>
                  </div>
                )}
                {partner.address && (
                  <div className="flex items-start gap-2 text-sm">
                    <MapPin className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
                    <span className="text-muted-foreground line-clamp-2">
                      {partner.address}
                      {partner.city && `, ${partner.city}`}
                    </span>
                  </div>
                )}
              </div>

              <div className="mt-4 pt-4 border-t border-border flex justify-end">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleEdit(partner)}
                >
                  <Edit2 className="h-4 w-4 mr-2" />
                  Edit
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Empty State */}
      {!isLoading && filteredPartners.length === 0 && (
        <div className="text-center py-12">
          <Building2 className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
          <p className="text-muted-foreground">No business partners found</p>
          <p className="text-sm text-muted-foreground mt-1">
            Add your first partner to get started
          </p>
        </div>
      )}
    </AppLayout>
  );
}