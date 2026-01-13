import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

const data = [
  { day: "Mon", good: 1200, damage: 45 },
  { day: "Tue", good: 1400, damage: 32 },
  { day: "Wed", good: 1100, damage: 28 },
  { day: "Thu", good: 1600, damage: 51 },
  { day: "Fri", good: 1350, damage: 38 },
  { day: "Sat", good: 900, damage: 22 },
  { day: "Sun", good: 0, damage: 0 },
];

export function ProductionChart() {
  return (
    <div className="bg-card rounded-lg border border-border p-6">
      <div className="mb-6">
        <h3 className="font-semibold text-foreground">Weekly Production</h3>
        <p className="text-sm text-muted-foreground">Good vs Damaged units this week</p>
      </div>
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
          <XAxis
            dataKey="day"
            stroke="hsl(var(--muted-foreground))"
            fontSize={12}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            stroke="hsl(var(--muted-foreground))"
            fontSize={12}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "hsl(var(--card))",
              border: "1px solid hsl(var(--border))",
              borderRadius: "8px",
            }}
          />
          <Legend />
          <Bar
            dataKey="good"
            name="Good Units"
            fill="hsl(var(--success))"
            radius={[4, 4, 0, 0]}
          />
          <Bar
            dataKey="damage"
            name="Damaged"
            fill="hsl(var(--destructive))"
            radius={[4, 4, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
