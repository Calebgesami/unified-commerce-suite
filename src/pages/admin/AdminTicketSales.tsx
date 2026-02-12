import { AdminLayout } from "@/components/admin/AdminLayout";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { Ticket } from "lucide-react";

const statusColor = (s: string) => {
  switch (s) {
    case "confirmed": return "default";
    case "pending": return "secondary";
    case "failed": case "cancelled": return "destructive";
    default: return "outline";
  }
};

const AdminTicketSales = () => {
  const { data: sales, isLoading } = useQuery({
    queryKey: ["admin-ticket-sales"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("ticket_sales")
        .select("*, events(name), ticket_types(name)")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-3xl font-bold">Ticket Sales</h1>
          <p className="text-muted-foreground">View ticket purchases and attendee lists.</p>
        </div>

        {isLoading ? (
          <p className="text-muted-foreground">Loading...</p>
        ) : !sales?.length ? (
          <div className="rounded-lg border border-dashed border-border p-12 text-center text-muted-foreground">
            <Ticket className="mx-auto h-8 w-8 mb-2 text-muted-foreground/50" />
            No ticket sales yet.
          </div>
        ) : (
          <div className="rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Event</TableHead>
                  <TableHead>Ticket Type</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead>Qty</TableHead>
                  <TableHead>Total</TableHead>
                  <TableHead>Code</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sales.map((sale) => (
                  <TableRow key={sale.id}>
                    <TableCell className="text-sm">{format(new Date(sale.created_at), "MMM d, yyyy")}</TableCell>
                    <TableCell className="font-medium">{(sale as any).events?.name || "-"}</TableCell>
                    <TableCell className="text-sm">{(sale as any).ticket_types?.name || "-"}</TableCell>
                    <TableCell>
                      <div>
                        <p className="font-medium">{sale.customer_name}</p>
                        {sale.customer_email && <p className="text-xs text-muted-foreground">{sale.customer_email}</p>}
                      </div>
                    </TableCell>
                    <TableCell className="text-sm">{sale.customer_phone}</TableCell>
                    <TableCell>{sale.quantity}</TableCell>
                    <TableCell className="font-medium">KES {sale.total_amount.toLocaleString()}</TableCell>
                    <TableCell><code className="text-xs bg-muted px-1 py-0.5 rounded">{sale.ticket_code.slice(0, 8)}</code></TableCell>
                    <TableCell>
                      <Badge variant={statusColor(sale.status) as any} className="text-xs">{sale.status}</Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default AdminTicketSales;
