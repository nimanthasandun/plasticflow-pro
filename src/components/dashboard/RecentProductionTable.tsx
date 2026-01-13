import { CheckCircle, XCircle } from "lucide-react";

interface ProductionJob {
  id: string;
  jobNumber: string;
  date: string;
  machine: string;
  mold: string;
  product: string;
  goodQty: number;
  damageQty: number;
  operator: string;
}

interface RecentProductionTableProps {
  jobs: ProductionJob[];
}

export function RecentProductionTable({ jobs }: RecentProductionTableProps) {
  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="px-6 py-4 border-b border-border">
        <h3 className="font-semibold text-foreground">Recent Production Jobs</h3>
        <p className="text-sm text-muted-foreground">Today's production activity</p>
      </div>
      <div className="overflow-x-auto">
        <table className="data-table">
          <thead>
            <tr>
              <th>Job #</th>
              <th>Machine</th>
              <th>Mold</th>
              <th>Product</th>
              <th>Good Qty</th>
              <th>Damage</th>
              <th>Operator</th>
            </tr>
          </thead>
          <tbody>
            {jobs.map((job) => (
              <tr key={job.id}>
                <td className="font-mono font-medium text-primary">{job.jobNumber}</td>
                <td>{job.machine}</td>
                <td>{job.mold}</td>
                <td className="font-medium">{job.product}</td>
                <td>
                  <span className="inline-flex items-center gap-1 text-success font-medium">
                    <CheckCircle className="h-4 w-4" />
                    {job.goodQty}
                  </span>
                </td>
                <td>
                  <span className="inline-flex items-center gap-1 text-destructive font-medium">
                    <XCircle className="h-4 w-4" />
                    {job.damageQty}
                  </span>
                </td>
                <td className="text-muted-foreground">{job.operator}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
