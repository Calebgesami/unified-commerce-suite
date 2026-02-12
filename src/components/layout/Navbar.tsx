import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Menu, X, ShoppingBag, LogIn, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import { useCart } from "@/contexts/CartContext";

const navLinks = [
  { to: "/", label: "Home" },
  { to: "/about", label: "About" },
  { to: "/shop", label: "Shop" },
  { to: "/tickets", label: "Events" },
  { to: "/gallery", label: "Gallery" },
];

export function Navbar() {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const { user, loading, signOut } = useAuth();
  const { totalItems } = useCart();

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/80 backdrop-blur-lg">
      <div className="container flex h-16 items-center justify-between">
        <Link to="/" className="flex items-center gap-2">
          <span className="font-display text-2xl font-bold tracking-tight text-foreground">ANTAGONIST</span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {navLinks.map((link) => (
            <Link key={link.to} to={link.to}
              className={cn("px-4 py-2 text-sm font-medium tracking-wide uppercase transition-colors hover:text-primary",
                location.pathname === link.to ? "text-primary" : "text-muted-foreground"
              )}
            >{link.label}</Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <Link to="/cart">
            <Button variant="ghost" size="icon" className="relative">
              <ShoppingBag className="h-5 w-5" />
              {totalItems > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                  {totalItems}
                </span>
              )}
            </Button>
          </Link>
          {!loading && (
            user ? (
              <Button variant="ghost" size="sm" className="gap-2 text-muted-foreground" onClick={signOut}>
                <LogOut className="h-4 w-4" /> Sign Out
              </Button>
            ) : (
              <Link to="/auth">
                <Button variant="ghost" size="sm" className="gap-2"><LogIn className="h-4 w-4" /> Sign In</Button>
              </Link>
            )
          )}
        </div>

        <div className="flex items-center gap-2 md:hidden">
          <Link to="/cart">
            <Button variant="ghost" size="icon" className="relative">
              <ShoppingBag className="h-5 w-5" />
              {totalItems > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                  {totalItems}
                </span>
              )}
            </Button>
          </Link>
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon">
                {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-72">
              <SheetTitle className="sr-only">Navigation Menu</SheetTitle>
              <nav className="mt-8 flex flex-col gap-1">
                {navLinks.map((link) => (
                  <Link key={link.to} to={link.to} onClick={() => setOpen(false)}
                    className={cn("rounded-md px-4 py-3 text-base font-medium tracking-wide uppercase transition-colors hover:bg-secondary",
                      location.pathname === link.to ? "text-primary bg-secondary" : "text-foreground"
                    )}
                  >{link.label}</Link>
                ))}
                <div className="my-2 border-t border-border" />
                {!loading && (
                  user ? (
                    <button onClick={() => { signOut(); setOpen(false); }}
                      className="flex items-center gap-3 rounded-md px-4 py-3 text-base font-medium text-muted-foreground transition-colors hover:bg-secondary"
                    ><LogOut className="h-4 w-4" /> Sign Out</button>
                  ) : (
                    <Link to="/auth" onClick={() => setOpen(false)}
                      className="flex items-center gap-3 rounded-md px-4 py-3 text-base font-medium text-foreground transition-colors hover:bg-secondary"
                    ><LogIn className="h-4 w-4" /> Sign In</Link>
                  )
                )}
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
