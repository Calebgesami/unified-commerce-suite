import { AdminLayout } from "@/components/admin/AdminLayout";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Plus, Trash2, FolderPlus, Upload } from "lucide-react";
import { useState, useRef } from "react";
import type { Tables } from "@/integrations/supabase/types";

type Album = Tables<"gallery_albums">;
type GalleryItem = Tables<"gallery_items">;

const AdminGallery = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [albumOpen, setAlbumOpen] = useState(false);
  const [albumName, setAlbumName] = useState("");
  const [albumDesc, setAlbumDesc] = useState("");
  const [selectedAlbum, setSelectedAlbum] = useState<string>("all");
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const { data: albums } = useQuery({
    queryKey: ["admin-albums"],
    queryFn: async () => {
      const { data, error } = await supabase.from("gallery_albums").select("*").order("sort_order");
      if (error) throw error;
      return data as Album[];
    },
  });

  const { data: items, isLoading } = useQuery({
    queryKey: ["admin-gallery-items", selectedAlbum],
    queryFn: async () => {
      let q = supabase.from("gallery_items").select("*").order("sort_order");
      if (selectedAlbum !== "all") q = q.eq("album_id", selectedAlbum);
      const { data, error } = await q;
      if (error) throw error;
      return data as GalleryItem[];
    },
  });

  const createAlbumMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("gallery_albums").insert({ name: albumName, description: albumDesc || null });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-albums"] });
      toast({ title: "Album created" });
      setAlbumName("");
      setAlbumDesc("");
      setAlbumOpen(false);
    },
  });

  const deleteAlbumMutation = useMutation({
    mutationFn: async (id: string) => {
      await supabase.from("gallery_items").update({ album_id: null }).eq("album_id", id);
      const { error } = await supabase.from("gallery_albums").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-albums"] });
      queryClient.invalidateQueries({ queryKey: ["admin-gallery-items"] });
      toast({ title: "Album deleted" });
      if (selectedAlbum !== "all") setSelectedAlbum("all");
    },
  });

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    setUploading(true);
    try {
      for (const file of Array.from(files)) {
        const ext = file.name.split(".").pop();
        const path = `${crypto.randomUUID()}.${ext}`;
        const { error: upErr } = await supabase.storage.from("gallery-media").upload(path, file);
        if (upErr) throw upErr;
        const { data } = supabase.storage.from("gallery-media").getPublicUrl(path);
        const fileType = file.type.startsWith("video") ? "video" : "image";
        const { error } = await supabase.from("gallery_items").insert({
          file_url: data.publicUrl,
          file_type: fileType,
          title: file.name.replace(/\.[^.]+$/, ""),
          album_id: selectedAlbum !== "all" ? selectedAlbum : null,
        });
        if (error) throw error;
      }
      queryClient.invalidateQueries({ queryKey: ["admin-gallery-items"] });
      toast({ title: "Media uploaded" });
    } catch {
      toast({ title: "Upload failed", variant: "destructive" });
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const deleteItemMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("gallery_items").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-gallery-items"] });
      toast({ title: "Item deleted" });
    },
  });

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-display text-3xl font-bold">Gallery</h1>
            <p className="text-muted-foreground">Manage albums and media uploads.</p>
          </div>
          <div className="flex gap-2">
            <Dialog open={albumOpen} onOpenChange={setAlbumOpen}>
              <DialogTrigger asChild>
                <Button variant="outline"><FolderPlus className="mr-2 h-4 w-4" />New Album</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Create Album</DialogTitle></DialogHeader>
                <div className="space-y-4 pt-2">
                  <Input placeholder="Album name" value={albumName} onChange={(e) => setAlbumName(e.target.value)} />
                  <Input placeholder="Description (optional)" value={albumDesc} onChange={(e) => setAlbumDesc(e.target.value)} />
                  <Button className="w-full" onClick={() => createAlbumMutation.mutate()} disabled={!albumName}>Create</Button>
                </div>
              </DialogContent>
            </Dialog>
            <div>
              <input ref={fileRef} type="file" accept="image/*,video/*" multiple className="hidden" onChange={handleUpload} />
              <Button onClick={() => fileRef.current?.click()} disabled={uploading}>
                <Upload className="mr-2 h-4 w-4" />{uploading ? "Uploading..." : "Upload Media"}
              </Button>
            </div>
          </div>
        </div>

        {/* Album filter & management */}
        <div className="flex items-center gap-4 flex-wrap">
          <Select value={selectedAlbum} onValueChange={setSelectedAlbum}>
            <SelectTrigger className="w-48"><SelectValue placeholder="Filter by album" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Media</SelectItem>
              {albums?.map((a) => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}
            </SelectContent>
          </Select>
          {selectedAlbum !== "all" && (
            <Button size="sm" variant="destructive" onClick={() => deleteAlbumMutation.mutate(selectedAlbum)}>
              <Trash2 className="mr-1 h-3 w-3" />Delete Album
            </Button>
          )}
        </div>

        {/* Gallery grid */}
        {isLoading ? (
          <p className="text-muted-foreground">Loading...</p>
        ) : !items?.length ? (
          <div className="rounded-lg border border-dashed border-border p-12 text-center text-muted-foreground">
            No media yet. Upload images or videos above.
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {items.map((item) => (
              <div key={item.id} className="group relative overflow-hidden rounded-lg border bg-card">
                {item.file_type === "video" ? (
                  <video src={item.file_url} className="aspect-square w-full object-cover" />
                ) : (
                  <img src={item.file_url} alt={item.title || ""} className="aspect-square w-full object-cover" />
                )}
                <div className="absolute inset-0 flex items-end bg-gradient-to-t from-foreground/60 to-transparent opacity-0 transition-opacity group-hover:opacity-100">
                  <div className="flex w-full items-center justify-between p-2">
                    <span className="truncate text-xs text-primary-foreground">{item.title}</span>
                    <Button size="icon" variant="ghost" className="h-7 w-7 text-primary-foreground" onClick={() => deleteItemMutation.mutate(item.id)}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default AdminGallery;
