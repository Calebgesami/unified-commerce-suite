import { Minus, Plus, Trash2, ShoppingBag } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useCart } from "@/contexts/CartContext";
import { usePageTitle } from "@/hooks/usePageTitle";

const Cart = () => {
  const { items, removeItem, updateQuantity, totalAmount } = useCart();
  usePageTitle("Cart");

  if (!items.length) {
    return (
      <div className="container py-12">
        <h1 className="font-display text-3xl font-bold mb-8">Shopping Cart</h1>
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="mb-4 rounded-full bg-muted p-4">
            <ShoppingBag className="h-8 w-8 text-muted-foreground" />
          </div>
          <h2 className="font-display text-xl font-semibold">Your Cart is Empty</h2>
          <p className="mt-2 text-muted-foreground mb-6">Browse our collection and add items to your cart.</p>
          <Link to="/shop"><Button>Continue Shopping</Button></Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container py-12">
      <h1 className="font-display text-3xl font-bold mb-8">Shopping Cart</h1>
      <div className="grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-4">
          {items.map((item) => (
            <div key={item.product.id} className="flex gap-4 rounded-lg border bg-card p-4">
              <div className="h-20 w-20 flex-shrink-0 overflow-hidden rounded-md bg-muted">
                {item.product.image_urls?.[0] ? (
                  <img src={item.product.image_urls[0]} alt={item.product.name} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full items-center justify-center"><ShoppingBag className="h-6 w-6 text-muted-foreground/30" /></div>
                )}
              </div>
              <div className="flex flex-1 flex-col justify-between">
                <div>
                  <h3 className="font-display font-semibold">{item.product.name}</h3>
                  <p className="text-sm text-muted-foreground">{item.product.category}</p>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => updateQuantity(item.product.id, item.quantity - 1)}>
                      <Minus className="h-3 w-3" />
                    </Button>
                    <span className="w-8 text-center font-medium">{item.quantity}</span>
                    <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => updateQuantity(item.product.id, item.quantity + 1)}>
                      <Plus className="h-3 w-3" />
                    </Button>
                  </div>
                  <p className="font-bold text-primary">KES {(item.product.price * item.quantity).toLocaleString()}</p>
                </div>
              </div>
              <Button variant="ghost" size="icon" className="self-start" onClick={() => removeItem(item.product.id)}>
                <Trash2 className="h-4 w-4 text-destructive" />
              </Button>
            </div>
          ))}
        </div>

        <div className="rounded-lg border bg-card p-6 h-fit space-y-4">
          <h2 className="font-display text-xl font-bold">Order Summary</h2>
          <div className="space-y-2 text-sm">
            {items.map((item) => (
              <div key={item.product.id} className="flex justify-between">
                <span className="text-muted-foreground">{item.product.name} x{item.quantity}</span>
                <span>KES {(item.product.price * item.quantity).toLocaleString()}</span>
              </div>
            ))}
          </div>
          <div className="border-t pt-4 flex justify-between font-bold text-lg">
            <span>Total</span>
            <span className="text-primary">KES {totalAmount.toLocaleString()}</span>
          </div>
          <Link to="/checkout" className="block">
            <Button className="w-full" size="lg">Proceed to Checkout</Button>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Cart;
