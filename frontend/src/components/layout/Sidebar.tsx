import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Package,
  Factory,
  Users,
  Truck,
  Wrench,
  FileText,
  Settings,
  ChevronDown,
  Boxes,
  Hammer,
  PackageCheck,
  Receipt,
  BarChart3,
  CircleDot,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface NavItem {
  label: string;
  href: string;
  icon: React.ElementType;
  children?: { label: string; href: string }[];
}

const navigation: NavItem[] = [
  { label: "Dashboard", href: "/", icon: LayoutDashboard },
  {
    label: "Business Partners",
    href: "/suppliers",
    icon: Truck,
    children: [
      { label: "Partners List", href: "/suppliers" },
      { label: "Accounts Ledger", href: "/accounts-ledger" },
    ],
  },
  {
    label: "Inventory",
    href: "/materials",
    icon: Package,
    children: [
      { label: "Raw Materials", href: "/materials" },
      { label: "Stock Overview", href: "/stock" },
    ],
  },
  { label: "Molds", href: "/molds", icon: Hammer },
  { label: "Machines", href: "/machines", icon: CircleDot },
  {
    label: "Production",
    href: "/production",
    icon: Factory,
    children: [
      { label: "Production Entry", href: "/production" },
      { label: "Production Jobs", href: "/production-jobs" },
      { label: "Production Output", href: "/production-output" },
      { label: "Damage Report", href: "/damage-report" },
    ],
  },
  { label: "Packing", href: "/packing", icon: PackageCheck },
  {
    label: "Sales & Invoice",
    href: "/create-invoice",
    icon: Receipt,
    children: [
      { label: "Create Invoice", href: "/create-invoice" },
      { label: "Sales Records", href: "/sales-records" },
    ],
  },
  { label: "Reports", href: "/reports", icon: BarChart3 },
  { label: "Maintenance", href: "/maintenance", icon: Wrench },
  { label: "Settings", href: "/settings", icon: Settings },
];

export function Sidebar() {
  const location = useLocation();
  const [expandedItems, setExpandedItems] = useState<string[]>(["Inventory", "Production"]);

  const toggleExpand = (label: string) => {
    setExpandedItems((prev) =>
      prev.includes(label)
        ? prev.filter((item) => item !== label)
        : [...prev, label]
    );
  };

  const isActive = (href: string) => location.pathname === href;
  const isParentActive = (item: NavItem) =>
    item.children?.some((child) => location.pathname === child.href);

  return (
    <aside className="fixed left-0 top-0 z-40 h-screen w-64 gradient-dark border-r border-sidebar-border">
      <div className="flex h-full flex-col">
        {/* Logo */}
        <div className="flex h-16 items-center gap-3 px-6 border-b border-sidebar-border">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg gradient-primary">
            <Factory className="h-5 w-5 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-sidebar-foreground">PlasticERP</h1>
            <p className="text-xs text-sidebar-foreground/60">Manufacturing System</p>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {navigation.map((item) => (
            <div key={item.label}>
              {item.children ? (
                <>
                  <button
                    onClick={() => toggleExpand(item.label)}
                    className={cn(
                      "nav-link w-full justify-between",
                      isParentActive(item) && "nav-link-active"
                    )}
                  >
                    <span className="flex items-center gap-3">
                      <item.icon className="h-5 w-5" />
                      {item.label}
                    </span>
                    <ChevronDown
                      className={cn(
                        "h-4 w-4 transition-transform",
                        expandedItems.includes(item.label) && "rotate-180"
                      )}
                    />
                  </button>
                  {expandedItems.includes(item.label) && (
                    <div className="ml-8 mt-1 space-y-1">
                      {item.children.map((child) => (
                        <Link
                          key={child.href}
                          to={child.href}
                          className={cn(
                            "block px-3 py-2 text-sm rounded-lg text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground transition-colors",
                            isActive(child.href) &&
                            "bg-sidebar-accent text-sidebar-primary font-medium"
                          )}
                        >
                          {child.label}
                        </Link>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <Link
                  to={item.href}
                  className={cn(
                    "nav-link",
                    isActive(item.href) && "nav-link-active"
                  )}
                >
                  <item.icon className="h-5 w-5" />
                  {item.label}
                </Link>
              )}
            </div>
          ))}
        </nav>

        {/* Footer */}
        <div className="p-4 border-t border-sidebar-border">
          <div className="flex items-center gap-3 px-3 py-2">
            <div className="h-8 w-8 rounded-full bg-sidebar-accent flex items-center justify-center">
              <span className="text-sm font-medium text-sidebar-foreground">A</span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-sidebar-foreground truncate">Admin User</p>
              <p className="text-xs text-sidebar-foreground/60 truncate">admin@factory.com</p>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
