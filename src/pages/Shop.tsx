import { motion } from "framer-motion";
import { usePageTitle } from "@/hooks/usePageTitle";
import { ShoppingBag } from "lucide-react";
import { ProductCardSkeleton } from "@/components/skeletons/ProductCardSkeleton";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useCart } from "@/contexts/CartContext";
import { useToast } from "@/hooks/use-toast";
import type { Tables } from "@/integrations/supabase/types";

type Product = Tables<"products">;

const CATEGORIES = ["All", "Men", "Women", "Accessories", "General"];

const Shop = () => {
  const [category, setCategory] = useState("All");
  const { addItem } = useCart();
  const { toast } = useToast();
  usePageTitle("Shop");

  const { data: products, isLoading } = useQuery({
    queryKey: ["public-products"],
    queryFn: async () => {
      const { data, error } = await supabase.from("products").select("*").eq("is_active", true).order("created_at", { ascending: false });
      if (error) throw error;
      return data as Product[];
    },
  });

  const filtered = category === "All" ? products : products?.filter((p) => p.category === category);

  const handleAddToCart = (product: Product) => {
    addItem(product);
    toast({ title: `${product.name} added to cart` });
  };

  return (
    <div>
      <section className="bg-foreground text-primary-foreground py-16 md:py-20">
        <div className="container">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="mx-auto max-w-2xl text-center">
            <p className="mb-3 text-sm font-medium uppercase tracking-[0.3em] text-primary">Collection</p>
            <h1 className="font-display text-4xl font-bold md:text-5xl">Our Shop</h1>
            <p className="mt-4 text-primary-foreground/70">Curated fashion pieces for men and women. Premium quality, unique style.</p>
          </motion.div>
        </div>
      </section>

      <section className="py-12">
        <div className="container">
          <div className="mb-8 flex justify-end">
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
              <SelectContent>
                {CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          {isLoading ? (
            <div className="grid gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <ProductCardSkeleton key={i} index={i} />
              ))}
            </div>
          ) : !filtered?.length ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <div className="mb-4 rounded-full bg-muted p-4"><ShoppingBag className="h-8 w-8 text-muted-foreground" /></div>
              <h2 className="font-display text-2xl font-semibold">No Products Found</h2>
              <p className="mt-2 text-muted-foreground">Check back soon for new arrivals!</p>
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {filtered.map((product, i) => (
                <motion.div key={product.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
                  className="group overflow-hidden rounded-lg border bg-card transition-shadow hover:shadow-lg"
                >
                  <div className="aspect-square overflow-hidden bg-muted">
                    {product.image_urls?.[0] ? (
                      <img src={product.image_urls[0]} alt={product.name} className="h-full w-full object-cover transition-transform group-hover:scale-105" />
                    ) : (
                      <div className="flex h-full items-center justify-center"><ShoppingBag className="h-12 w-12 text-muted-foreground/30" /></div>
                    )}
                  </div>
                  <div className="p-4">
                    <Badge variant="secondary" className="mb-2 text-[10px]">{product.category}</Badge>
                    <h3 className="font-display text-lg font-semibold">{product.name}</h3>
                    {product.description && <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{product.description}</p>}
                    <div className="mt-3 flex items-center justify-between">
                      <p className="text-lg font-bold text-primary">KES {product.price.toLocaleString()}</p>
                      <Button size="sm" onClick={() => handleAddToCart(product)}>
                        <ShoppingBag className="mr-1 h-4 w-4" /> Add
                      </Button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default Shop;
