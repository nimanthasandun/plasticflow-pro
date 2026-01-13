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
  FileText,
  Download,
  Factory,
  Package,
  TrendingUp,
  Wrench,
  Receipt,
  BarChart3,
} from "lucide-react";

const reportTypes = [
  {
    id: "production",
    name: "Production Report",
    description: "Daily/weekly/monthly production summary by machine and mold",
    icon: Factory,
  },
  {
    id: "stock",
    name: "Stock Report",
    description: "Current stock levels and movement history",
    icon: Package,
  },
  {
    id: "sales",
    name: "Sales Report",
    description: "Sales summary, customer-wise and product-wise analysis",
    icon: TrendingUp,
  },
  {
    id: "maintenance",
    name: "Maintenance Report",
    description: "Machine maintenance history and cost analysis",
    icon: Wrench,
  },
  {
    id: "invoice",
    name: "Invoice Report",
    description: "Invoice listing with payment status and dues",
    icon: Receipt,
  },
  {
    id: "material",
    name: "Material Usage Report",
    description: "Raw material consumption analysis by production jobs",
    icon: BarChart3,
  },
];

export default function Reports() {
  return (
    <AppLayout title="Reports" subtitle="Generate and export business reports">
      {/* Filters */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="text-lg">Report Filters</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="space-y-2">
              <Label>Date From</Label>
              <Input type="date" />
            </div>
            <div className="space-y-2">
              <Label>Date To</Label>
              <Input
                type="date"
                defaultValue={new Date().toISOString().split("T")[0]}
              />
            </div>
            <div className="space-y-2">
              <Label>Machine</Label>
              <Select>
                <SelectTrigger>
                  <SelectValue placeholder="All Machines" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Machines</SelectItem>
                  <SelectItem value="1">Machine 1</SelectItem>
                  <SelectItem value="2">Machine 2</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Product</Label>
              <Select>
                <SelectTrigger>
                  <SelectValue placeholder="All Products" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Products</SelectItem>
                  <SelectItem value="1">Baby Plate</SelectItem>
                  <SelectItem value="2">Container Lid</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Report Types */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {reportTypes.map((report) => (
          <Card
            key={report.id}
            className="hover:border-primary/30 transition-colors cursor-pointer"
          >
            <CardContent className="pt-6">
              <div className="flex items-start gap-4">
                <div className="p-3 rounded-xl bg-primary/10">
                  <report.icon className="h-6 w-6 text-primary" />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-foreground mb-1">
                    {report.name}
                  </h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    {report.description}
                  </p>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm">
                      <FileText className="h-4 w-4 mr-1" />
                      PDF
                    </Button>
                    <Button variant="outline" size="sm">
                      <Download className="h-4 w-4 mr-1" />
                      Excel
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </AppLayout>
  );
}
