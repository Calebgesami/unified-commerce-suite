import { AdminLayout } from "@/components/admin/AdminLayout";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Plus, Trash2, Edit, Upload } from "lucide-react";
import { useState, useRef } from "react";
import { format } from "date-fns";
import type { Tables } from "@/integrations/supabase/types";

type Event = Tables<"events">;
type TicketType = Tables<"ticket_types">;

interface TicketTypeForm {
  name: string;
  price: string;
  quantity_available: string;
}

const AdminEvents = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Event | null>(null);
  const [form, setForm] = useState({ name: "", description: "", venue: "", event_date: "", end_date: "", image_url: "" });
  const [ticketTypes, setTicketTypes] = useState<TicketTypeForm[]>([{ name: "Regular", price: "0", quantity_available: "100" }]);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const { data: events, isLoading } = useQuery({
    queryKey: ["admin-events"],
    queryFn: async () => {
      const { data, error } = await supabase.from("events").select("*").order("event_date", { ascending: false });
      if (error) throw error;
      return data as Event[];
    },
  });

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const path = `${crypto.randomUUID()}.${file.name.split(".").pop()}`;
      const { error } = await supabase.storage.from("event-images").upload(path, file);
      if (error) throw error;
      const { data } = supabase.storage.from("event-images").getPublicUrl(path);
      setForm((f) => ({ ...f, image_url: data.publicUrl }));
      toast({ title: "Image uploaded" });
    } catch {
      toast({ title: "Upload failed", variant: "destructive" });
    } finally {
      setUploading(false);
    }
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        name: form.name,
        description: form.description || null,
        venue: form.venue || null,
        event_date: form.event_date,
        end_date: form.end_date || null,
        image_url: form.image_url || null,
      };
      if (editing) {
        const { error } = await supabase.from("events").update(payload).eq("id", editing.id);
        if (error) throw error;
        // Update ticket types
        await supabase.from("ticket_types").delete().eq("event_id", editing.id);
        if (ticketTypes.length > 0) {
          const { error: ttErr } = await supabase.from("ticket_types").insert(
            ticketTypes.map((tt) => ({ event_id: editing.id, name: tt.name, price: parseFloat(tt.price) || 0, quantity_available: parseInt(tt.quantity_available) || 0 }))
          );
          if (ttErr) throw ttErr;
        }
      } else {
        const { data: newEvent, error } = await supabase.from("events").insert(payload).select().single();
        if (error) throw error;
        if (ticketTypes.length > 0) {
          const { error: ttErr } = await supabase.from("ticket_types").insert(
            ticketTypes.map((tt) => ({ event_id: newEvent.id, name: tt.name, price: parseFloat(tt.price) || 0, quantity_available: parseInt(tt.quantity_available) || 0 }))
          );
          if (ttErr) throw ttErr;
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-events"] });
      toast({ title: editing ? "Event updated" : "Event created" });
      resetForm();
    },
    onError: (err) => toast({ title: "Save failed", description: String(err), variant: "destructive" }),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await supabase.from("ticket_types").delete().eq("event_id", id);
      const { error } = await supabase.from("events").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-events"] });
      toast({ title: "Event deleted" });
    },
  });

  const resetForm = () => {
    setForm({ name: "", description: "", venue: "", event_date: "", end_date: "", image_url: "" });
    setTicketTypes([{ name: "Regular", price: "0", quantity_available: "100" }]);
    setEditing(null);
    setOpen(false);
  };

  const startEdit = async (ev: Event) => {
    setEditing(ev);
    setForm({
      name: ev.name,
      description: ev.description || "",
      venue: ev.venue || "",
      event_date: ev.event_date ? ev.event_date.slice(0, 16) : "",
      end_date: ev.end_date ? ev.end_date.slice(0, 16) : "",
      image_url: ev.image_url || "",
    });
    const { data } = await supabase.from("ticket_types").select("*").eq("event_id", ev.id);
    if (data && data.length > 0) {
      setTicketTypes(data.map((tt: TicketType) => ({ name: tt.name, price: String(tt.price), quantity_available: String(tt.quantity_available) })));
    } else {
      setTicketTypes([{ name: "Regular", price: "0", quantity_available: "100" }]);
    }
    setOpen(true);
  };

  const addTicketType = () => setTicketTypes([...ticketTypes, { name: "", price: "0", quantity_available: "50" }]);
  const removeTicketType = (i: number) => setTicketTypes(ticketTypes.filter((_, j) => j !== i));
  const updateTicketType = (i: number, field: keyof TicketTypeForm, value: string) => {
    const updated = [...ticketTypes];
    updated[i] = { ...updated[i], [field]: value };
    setTicketTypes(updated);
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-display text-3xl font-bold">Events</h1>
            <p className="text-muted-foreground">Create and manage events with ticket types.</p>
          </div>
          <Dialog open={open} onOpenChange={(v) => { if (!v) resetForm(); setOpen(v); }}>
            <DialogTrigger asChild>
              <Button><Plus className="mr-2 h-4 w-4" />Add Event</Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>{editing ? "Edit Event" : "New Event"}</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-2">
                <Input placeholder="Event name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                <Textarea placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                <Input placeholder="Venue" value={form.venue} onChange={(e) => setForm({ ...form, venue: e.target.value })} />
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-xs text-muted-foreground">Start Date</label>
                    <Input type="datetime-local" value={form.event_date} onChange={(e) => setForm({ ...form, event_date: e.target.value })} />
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground">End Date (optional)</label>
                    <Input type="datetime-local" value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} />
                  </div>
                </div>
                <div>
                  <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                  <Button variant="outline" type="button" onClick={() => fileRef.current?.click()} disabled={uploading}>
                    <Upload className="mr-2 h-4 w-4" />{uploading ? "Uploading..." : "Upload Banner"}
                  </Button>
                  {form.image_url && <img src={form.image_url} alt="" className="mt-2 h-24 rounded object-cover" />}
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold">Ticket Types</h3>
                    <Button size="sm" variant="outline" onClick={addTicketType}><Plus className="mr-1 h-3 w-3" />Add</Button>
                  </div>
                  {ticketTypes.map((tt, i) => (
                    <div key={i} className="flex gap-2 items-end">
                      <Input placeholder="Name" value={tt.name} onChange={(e) => updateTicketType(i, "name", e.target.value)} className="flex-1" />
                      <Input type="number" placeholder="Price" value={tt.price} onChange={(e) => updateTicketType(i, "price", e.target.value)} className="w-24" />
                      <Input type="number" placeholder="Qty" value={tt.quantity_available} onChange={(e) => updateTicketType(i, "quantity_available", e.target.value)} className="w-20" />
                      {ticketTypes.length > 1 && (
                        <Button size="icon" variant="ghost" onClick={() => removeTicketType(i)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                      )}
                    </div>
                  ))}
                </div>

                <Button className="w-full" onClick={() => saveMutation.mutate()} disabled={!form.name || !form.event_date || saveMutation.isPending}>
                  {saveMutation.isPending ? "Saving..." : editing ? "Update" : "Create"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {isLoading ? (
          <p className="text-muted-foreground">Loading...</p>
        ) : !events?.length ? (
          <div className="rounded-lg border border-dashed border-border p-12 text-center text-muted-foreground">No events yet.</div>
        ) : (
          <div className="rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Image</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Venue</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-24">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {events.map((ev) => (
                  <TableRow key={ev.id}>
                    <TableCell>
                      {ev.image_url ? <img src={ev.image_url} alt={ev.name} className="h-10 w-10 rounded object-cover" /> : <div className="h-10 w-10 rounded bg-muted" />}
                    </TableCell>
                    <TableCell className="font-medium">{ev.name}</TableCell>
                    <TableCell>{format(new Date(ev.event_date), "MMM d, yyyy")}</TableCell>
                    <TableCell>{ev.venue || "—"}</TableCell>
                    <TableCell><Badge variant={ev.is_active ? "default" : "secondary"}>{ev.is_active ? "Active" : "Inactive"}</Badge></TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button size="icon" variant="ghost" onClick={() => startEdit(ev)}><Edit className="h-4 w-4" /></Button>
                        <Button size="icon" variant="ghost" onClick={() => deleteMutation.mutate(ev.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                      </div>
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

export default AdminEvents;
