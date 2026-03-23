import { AdminLayout } from "@/components/admin/AdminLayout";
import { DashboardSkeleton } from "@/components/skeletons/DashboardSkeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ShoppingBag, ClipboardList, Calendar, DollarSign, TrendingUp, Users, Ticket } from "lucide-react";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, CartesianGrid, Area, AreaChart } from "recharts";

interface DashboardStats {
  products: number;
  orders: number;
  events: number;
  revenue: number;
  ticketSales: number;
  pendingOrders: number;
}

const AdminDashboard = () => {
  const [stats, setStats] = useState<DashboardStats>({
    products: 0, orders: 0, events: 0, revenue: 0, ticketSales: 0, pendingOrders: 0,
  });
  const [recentOrders, setRecentOrders] = useState<any[]>([]);
  const [ordersByDay, setOrdersByDay] = useState<any[]>([]);
  const [orderStatusData, setOrderStatusData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [productsRes, ordersRes, eventsRes, ticketSalesRes] = await Promise.all([
        supabase.from("products").select("id", { count: "exact", head: true }),
        supabase.from("orders").select("*"),
        supabase.from("events").select("id", { count: "exact", head: true }),
        supabase.from("ticket_sales").select("id, total_amount, status", { count: "exact" }),
      ]);

      const orders = ordersRes.data || [];
      const ticketSales = ticketSalesRes.data || [];

      const revenue = orders
        .filter((o) => o.status === "completed" || o.status === "paid")
        .reduce((sum, o) => sum + Number(o.total_amount), 0)
        + ticketSales
        .filter((t) => t.status === "completed" || t.status === "paid")
        .reduce((sum, t) => sum + Number(t.total_amount), 0);

      const pendingOrders = orders.filter((o) => o.status === "pending").length;

      setStats({
        products: productsRes.count || 0,
        orders: orders.length,
        events: eventsRes.count || 0,
        revenue,
        ticketSales: ticketSalesRes.count || 0,
        pendingOrders,
      });

      // Recent orders (last 5)
      setRecentOrders(orders.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()).slice(0, 5));

      // Orders by day (last 7 days)
      const last7Days: any[] = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const dayStr = d.toLocaleDateString("en-US", { weekday: "short" });
        const dateStr = d.toISOString().slice(0, 10);
        const dayOrders = orders.filter((o) => o.created_at?.slice(0, 10) === dateStr);
        const dayRevenue = dayOrders.reduce((s, o) => s + Number(o.total_amount), 0);
        last7Days.push({ day: dayStr, orders: dayOrders.length, revenue: dayRevenue });
      }
      setOrdersByDay(last7Days);

      // Order status breakdown
      const statusMap: Record<string, number> = {};
      orders.forEach((o) => {
        statusMap[o.status] = (statusMap[o.status] || 0) + 1;
      });
      setOrderStatusData(
        Object.entries(statusMap).map(([name, value]) => ({ name, value }))
      );
    } catch (err) {
      console.error("Dashboard fetch error:", err);
    } finally {
      setLoading(false);
    }
  };

  const statCards = [
    { label: "Products", value: stats.products.toString(), icon: ShoppingBag, color: "text-primary" },
    { label: "Orders", value: stats.orders.toString(), icon: ClipboardList, color: "text-accent" },
    { label: "Ticket Sales", value: stats.ticketSales.toString(), icon: Ticket, color: "text-[hsl(var(--success))]" },
    { label: "Revenue", value: `KES ${stats.revenue.toLocaleString()}`, icon: DollarSign, color: "text-[hsl(var(--warning))]" },
    { label: "Events", value: stats.events.toString(), icon: Calendar, color: "text-primary" },
    { label: "Pending Orders", value: stats.pendingOrders.toString(), icon: TrendingUp, color: "text-destructive" },
  ];

  const PIE_COLORS = [
    "hsl(20, 80%, 52%)",
    "hsl(35, 60%, 50%)",
    "hsl(145, 63%, 42%)",
    "hsl(38, 92%, 50%)",
    "hsl(0, 72%, 51%)",
    "hsl(200, 60%, 50%)",
  ];

  const chartConfig = {
    orders: { label: "Orders", color: "hsl(20, 80%, 52%)" },
    revenue: { label: "Revenue", color: "hsl(35, 60%, 50%)" },
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="space-y-6">
          <div>
            <h1 className="font-display text-3xl font-bold">Dashboard</h1>
            <p className="text-muted-foreground">Welcome to the ANTAGONIST admin panel.</p>
          </div>
          <DashboardSkeleton />
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-3xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground">Welcome to the ANTAGONIST admin panel.</p>
        </div>

        {/* Stats Grid */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {statCards.map((stat) => (
            <Card key={stat.label}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {stat.label}
                </CardTitle>
                <stat.icon className={`h-4 w-4 ${stat.color}`} />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{loading ? "..." : stat.value}</div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Charts Row */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Orders per day */}
          <Card>
            <CardHeader>
              <CardTitle className="font-display text-lg">Orders (Last 7 Days)</CardTitle>
            </CardHeader>
            <CardContent>
              <ChartContainer config={chartConfig} className="h-[250px] w-full">
                <BarChart data={ordersByDay}>
                  <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Bar dataKey="orders" fill="hsl(20, 80%, 52%)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ChartContainer>
            </CardContent>
          </Card>

          {/* Revenue trend */}
          <Card>
            <CardHeader>
              <CardTitle className="font-display text-lg">Revenue Trend (7 Days)</CardTitle>
            </CardHeader>
            <CardContent>
              <ChartContainer config={chartConfig} className="h-[250px] w-full">
                <AreaChart data={ordersByDay}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(30, 10%, 88%)" />
                  <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Area type="monotone" dataKey="revenue" stroke="hsl(35, 60%, 50%)" fill="hsl(35, 60%, 50%)" fillOpacity={0.2} />
                </AreaChart>
              </ChartContainer>
            </CardContent>
          </Card>

          {/* Order status pie */}
          <Card>
            <CardHeader>
              <CardTitle className="font-display text-lg">Order Status Breakdown</CardTitle>
            </CardHeader>
            <CardContent>
              {orderStatusData.length === 0 && !loading ? (
                <p className="text-sm text-muted-foreground text-center py-12">No orders yet.</p>
              ) : (
                <ChartContainer config={chartConfig} className="h-[250px] w-full">
                  <PieChart>
                    <Pie data={orderStatusData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={90} label={({ name, value }) => `${name}: ${value}`}>
                      {orderStatusData.map((_, i) => (
                        <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <ChartTooltip content={<ChartTooltipContent />} />
                  </PieChart>
                </ChartContainer>
              )}
            </CardContent>
          </Card>

          {/* Recent Orders */}
          <Card>
            <CardHeader>
              <CardTitle className="font-display text-lg">Recent Orders</CardTitle>
            </CardHeader>
            <CardContent>
              {recentOrders.length === 0 && !loading ? (
                <p className="text-sm text-muted-foreground text-center py-12">No orders yet.</p>
              ) : (
                <div className="space-y-3">
                  {recentOrders.map((order) => (
                    <div key={order.id} className="flex items-center justify-between rounded-lg border border-border p-3">
                      <div>
                        <p className="text-sm font-medium">{order.customer_name}</p>
                        <p className="text-xs text-muted-foreground">
                          {new Date(order.created_at).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold">KES {Number(order.total_amount).toLocaleString()}</p>
                        <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                          order.status === "completed" || order.status === "paid"
                            ? "bg-[hsl(145,63%,42%)]/20 text-[hsl(145,63%,42%)]"
                            : order.status === "pending"
                            ? "bg-[hsl(38,92%,50%)]/20 text-[hsl(38,92%,50%)]"
                            : "bg-destructive/20 text-destructive"
                        }`}>
                          {order.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </AdminLayout>
  );
};

export default AdminDashboard;
