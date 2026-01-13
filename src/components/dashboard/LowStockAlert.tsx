import { AlertTriangle } from "lucide-react";

interface LowStockItem {
  name: string;
  code: string;
  currentStock: number;
  reorderLevel: number;
  unit: string;
}

interface LowStockAlertProps {
  items: LowStockItem[];
}

export function LowStockAlert({ items }: LowStockAlertProps) {
  return (
    <div className="stat-card border-warning/20 bg-warning/5">
      <div className="flex items-center gap-3 mb-4">
        <div className="p-2 rounded-lg bg-warning/10">
          <AlertTriangle className="h-5 w-5 text-warning" />
        </div>
        <div>
          <h3 className="font-semibold text-foreground">Low Stock Alerts</h3>
          <p className="text-sm text-muted-foreground">{items.length} items need attention</p>
        </div>
      </div>
      <div className="space-y-3">
        {items.map((item) => (
          <div
            key={item.code}
            className="flex items-center justify-between py-2 border-b border-border last:border-0"
          >
            <div>
              <p className="font-medium text-foreground">{item.name}</p>
              <p className="text-xs text-muted-foreground font-mono">{item.code}</p>
            </div>
            <div className="text-right">
              <p className="font-semibold text-destructive">
                {item.currentStock} {item.unit}
              </p>
              <p className="text-xs text-muted-foreground">
                Min: {item.reorderLevel} {item.unit}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
