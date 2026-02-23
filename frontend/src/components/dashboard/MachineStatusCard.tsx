import { CircleDot, Clock, Wrench } from "lucide-react";
import { cn } from "@/lib/utils";

interface MachineStatusCardProps {
  name: string;
  code: string;
  status: "running" | "idle" | "maintenance" | "active" | "inactive";
  currentJob?: string;
  uptime?: string;
}

export function MachineStatusCard({
  name,
  code,
  status,
  currentJob,
  uptime,
}: MachineStatusCardProps) {
  const statusConfig = {
    running: {
      label: "Running",
      icon: CircleDot,
      className: "status-badge-success",
      dotClass: "bg-success animate-pulse",
    },
    active: {
      label: "Active",
      icon: CircleDot,
      className: "status-badge-success",
      dotClass: "bg-success animate-pulse",
    },
    idle: {
      label: "Idle",
      icon: Clock,
      className: "status-badge-warning",
      dotClass: "bg-warning",
    },
    inactive: {
      label: "Inactive",
      icon: Clock,
      className: "status-badge-warning",
      dotClass: "bg-warning",
    },
    maintenance: {
      label: "Maintenance",
      icon: Wrench,
      className: "status-badge-danger",
      dotClass: "bg-destructive",
    },
  };

  const config = statusConfig[status] || statusConfig.idle;
  const Icon = config.icon;

  return (
    <div className="stat-card">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="font-semibold text-foreground">{name}</h3>
          <p className="text-sm text-muted-foreground font-mono">{code}</p>
        </div>
        <span className={cn("status-badge", config.className)}>
          <span className={cn("w-2 h-2 rounded-full mr-1.5", config.dotClass)} />
          {config.label}
        </span>
      </div>
      {currentJob && (
        <div className="text-sm">
          <span className="text-muted-foreground">Current Job: </span>
          <span className="font-medium text-foreground">{currentJob}</span>
        </div>
      )}
      {uptime && (
        <div className="text-sm mt-1">
          <span className="text-muted-foreground">Uptime: </span>
          <span className="font-medium text-foreground">{uptime}</span>
        </div>
      )}
    </div>
  );
}
