import { useEffect } from "react";

export function usePageTitle(title: string) {
  useEffect(() => {
    document.title = title ? `${title} | ANTAGONIST` : "ANTAGONIST — Premium Clothing & Lifestyle";
  }, [title]);
}
