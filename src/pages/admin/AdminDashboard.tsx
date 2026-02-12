import { AdminLayout } from "@/components/admin/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ShoppingBag, ClipboardList, Calendar, DollarSign } from "lucide-react";

const stats = [
  { label: "Products", value: "0", icon: ShoppingBag, color: "text-primary" },
  { label: "Orders", value: "0", icon: ClipboardList, color: "text-accent" },
  { label: "Events", value: "0", icon: Calendar, color: "text-success" },
  { label: "Revenue", value: "KES 0", icon: DollarSign, color: "text-warning" },
];

const AdminDashboard = () => {
  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-3xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground">Welcome to the ANTAGONIST admin panel.</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((stat) => (
            <Card key={stat.label}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {stat.label}
                </CardTitle>
                <stat.icon className={`h-4 w-4 ${stat.color}`} />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stat.value}</div>
              </CardContent>
            </Card>
          ))}
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="font-display">Quick Start</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground space-y-2">
            <p>• Navigate to <strong>Products</strong> to add your clothing catalog.</p>
            <p>• Use <strong>Events</strong> to create events and manage ticket types.</p>
            <p>• Upload media to the <strong>Gallery</strong> section.</p>
            <p>• Track <strong>Orders</strong> and <strong>Ticket Sales</strong> as they come in.</p>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
};

export default AdminDashboard;
