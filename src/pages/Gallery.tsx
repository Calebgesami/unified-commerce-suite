import { motion } from "framer-motion";
import { Image as ImageIcon } from "lucide-react";
import { GalleryItemSkeleton } from "@/components/skeletons/GalleryItemSkeleton";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useState } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import type { Tables } from "@/integrations/supabase/types";
import { usePageTitle } from "@/hooks/usePageTitle";

type Album = Tables<"gallery_albums">;
type GalleryItem = Tables<"gallery_items">;

const Gallery = () => {
  const [selectedAlbum, setSelectedAlbum] = useState<string>("all");
  const [lightbox, setLightbox] = useState<GalleryItem | null>(null);
  usePageTitle("Gallery");

  const { data: albums } = useQuery({
    queryKey: ["public-albums"],
    queryFn: async () => {
      const { data, error } = await supabase.from("gallery_albums").select("*").order("sort_order");
      if (error) throw error;
      return data as Album[];
    },
  });

  const { data: items, isLoading } = useQuery({
    queryKey: ["public-gallery", selectedAlbum],
    queryFn: async () => {
      let q = supabase.from("gallery_items").select("*").order("sort_order");
      if (selectedAlbum !== "all") q = q.eq("album_id", selectedAlbum);
      const { data, error } = await q;
      if (error) throw error;
      return data as GalleryItem[];
    },
  });

  return (
    <div>
      <section className="bg-foreground text-primary-foreground py-16 md:py-20">
        <div className="container">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="mx-auto max-w-2xl text-center">
            <p className="mb-3 text-sm font-medium uppercase tracking-[0.3em] text-primary">Visual Stories</p>
            <h1 className="font-display text-4xl font-bold md:text-5xl">Gallery</h1>
            <p className="mt-4 text-primary-foreground/70">Explore our curated collection of photography and visual art.</p>
          </motion.div>
        </div>
      </section>

      <section className="py-12">
        <div className="container">
          {/* Album tabs */}
          {albums && albums.length > 0 && (
            <div className="mb-8 flex flex-wrap gap-2">
              <button onClick={() => setSelectedAlbum("all")}
                className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${selectedAlbum === "all" ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-muted/80"}`}
              >All</button>
              {albums.map((a) => (
                <button key={a.id} onClick={() => setSelectedAlbum(a.id)}
                  className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${selectedAlbum === a.id ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-muted/80"}`}
                >{a.name}</button>
              ))}
            </div>
          )}

          {isLoading ? (
            <div className="columns-2 gap-4 sm:columns-3 md:columns-4">
              {Array.from({ length: 12 }).map((_, i) => (
                <GalleryItemSkeleton key={i} index={i} />
              ))}
            </div>
          ) : !items?.length ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <div className="mb-4 rounded-full bg-muted p-4"><ImageIcon className="h-8 w-8 text-muted-foreground" /></div>
              <h2 className="font-display text-2xl font-semibold">Gallery Coming Soon</h2>
              <p className="mt-2 text-muted-foreground">Our creative gallery is being curated.</p>
            </div>
          ) : (
            <div className="columns-2 gap-4 sm:columns-3 md:columns-4">
              {items.map((item, i) => (
                <motion.div key={item.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.03 }}
                  className="mb-4 cursor-pointer overflow-hidden rounded-lg"
                  onClick={() => item.file_type === "image" && setLightbox(item)}
                >
                  {item.file_type === "video" ? (
                    <video src={item.file_url} controls className="w-full rounded-lg" />
                  ) : (
                    <img src={item.file_url} alt={item.title || ""} className="w-full rounded-lg transition-transform hover:scale-[1.02]" loading="lazy" />
                  )}
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Lightbox */}
      <Dialog open={!!lightbox} onOpenChange={() => setLightbox(null)}>
        <DialogContent className="max-w-4xl border-0 bg-transparent p-0 shadow-none">
          {lightbox && (
            <img src={lightbox.file_url} alt={lightbox.title || ""} className="w-full rounded-lg" />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Gallery;
