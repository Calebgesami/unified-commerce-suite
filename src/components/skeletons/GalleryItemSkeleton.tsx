import { Skeleton } from "@/components/ui/skeleton";
import { motion } from "framer-motion";

const heights = ["h-48", "h-56", "h-64", "h-40", "h-52", "h-60"];

export function GalleryItemSkeleton({ index = 0 }: { index?: number }) {
  const h = heights[index % heights.length];
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: index * 0.05, duration: 0.4 }}
      className="mb-4 break-inside-avoid"
    >
      <Skeleton className={`${h} w-full rounded-lg`} />
    </motion.div>
  );
}
