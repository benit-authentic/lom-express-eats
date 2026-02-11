import { ShoppingBag, Trash2, Plus, Minus } from 'lucide-react';
import { useCartStore } from '@/stores/cartStore';
import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';

interface CartSummaryProps {
  className?: string;
  compact?: boolean;
  deliveryFee?: number | null; // null = pas encore calculé
  hideTotal?: boolean; // Ne pas afficher le total si pas de frais
  hideButton?: boolean; // Cacher le bouton Commander
}

export const CartSummary = ({ 
  className, 
  compact = false,
  deliveryFee = null,
  hideTotal = false,
  hideButton = false
}: CartSummaryProps) => {
  const { items, removeItem, updateQuantity, getTotalItems, getSubtotal, clearCart } = useCartStore();
  
  const totalItems = getTotalItems();
  const subtotal = getSubtotal();
  const total = deliveryFee !== null ? subtotal + deliveryFee : null;

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('fr-TG').format(price) + ' FCFA';
  };

  if (compact) {
    // Compact mode ne montre le total que si deliveryFee est calculé
    if (total === null) return null;
    
    return (
      <Link
        to="/cart"
        className={cn(
          "fixed bottom-6 right-6 z-50",
          "flex items-center gap-3 px-6 py-4 rounded-2xl",
          "bg-gradient-to-r from-primary to-primary/80 text-primary-foreground font-semibold",
          "shadow-2xl shadow-primary/50 transition-all duration-300",
          "hover:scale-110 hover:shadow-primary/70 active:scale-95",
          "animate-slide-up",
          totalItems === 0 && "hidden",
          className
        )}
      >
        <div className="relative">
          <ShoppingBag className="h-6 w-6" />
          <span className="absolute -top-2 -right-2 w-5 h-5 bg-white text-primary text-xs font-bold rounded-full flex items-center justify-center animate-pulse">
            {totalItems}
          </span>
        </div>
        <span className="text-lg">{formatPrice(total)}</span>
      </Link>
    );
  }

  return (
    <div className={cn("bg-card rounded-2xl shadow-lg border border-border/50 overflow-hidden", className)}>
      {/* Header */}
      <div className="p-4 bg-gradient-to-r from-primary/5 to-primary/10 border-b border-border">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-primary/10 rounded-xl">
              <ShoppingBag className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h2 className="font-bold text-lg">Votre panier</h2>
              <span className="text-xs text-muted-foreground">
                {totalItems} article{totalItems > 1 ? 's' : ''}
              </span>
            </div>
          </div>
          
          {totalItems > 0 && (
            <button
              onClick={clearCart}
              className="text-sm px-3 py-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all"
            >
              Vider
            </button>
          )}
        </div>
      </div>

      {/* Items */}
      {totalItems === 0 ? (
        <div className="p-8 text-center">
          <div className="text-4xl mb-3">🛒</div>
          <p className="text-muted-foreground">Votre panier est vide</p>
          <Link
            to="/menu"
            className="inline-block mt-4 text-primary font-medium hover:underline"
          >
            Découvrir le menu
          </Link>
        </div>
      ) : (
        <>          <div className="p-4 space-y-3 max-h-[400px] overflow-y-auto scrollbar-hide">
            {items.map((item, index) => (
              <div 
                key={item.menuItem._id} 
                className="flex gap-3 p-3 rounded-xl hover:bg-muted/50 transition-all duration-200"
                style={{ animationDelay: `${index * 50}ms` }}
              >
                {/* Image */}
                <div className="w-16 h-16 rounded-xl overflow-hidden bg-gradient-to-br from-muted to-muted/50 shrink-0 shadow-sm">
                  {item.menuItem.imageUrl ? (
                    <img
                      src={item.menuItem.imageUrl}
                      alt={item.menuItem.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-2xl">
                      🍽️
                    </div>
                  )}
                </div>
                
                {/* Info */}
                <div className="flex-1 min-w-0">
                  <h4 className="font-semibold text-foreground truncate">
                    {item.menuItem.name}
                  </h4>
                  <p className="text-sm text-primary font-bold mt-0.5">
                    {formatPrice(item.menuItem.price)}
                  </p>
                  
                  {/* Quantity controls */}
                  <div className="flex items-center gap-2 mt-2">
                    <button
                      onClick={() => updateQuantity(item.menuItem._id, item.quantity - 1)}
                      className="w-8 h-8 rounded-lg bg-primary/10 hover:bg-primary/20 flex items-center justify-center transition-all hover:scale-110 active:scale-95"
                    >
                      <Minus className="h-4 w-4 text-primary" />
                    </button>
                    <span className="font-bold text-base min-w-[24px] text-center">{item.quantity}</span>
                    <button
                      onClick={() => updateQuantity(item.menuItem._id, item.quantity + 1)}
                      className="w-8 h-8 rounded-lg bg-primary/10 hover:bg-primary/20 flex items-center justify-center transition-all hover:scale-110 active:scale-95"
                    >
                      <Plus className="h-4 w-4 text-primary" />
                    </button>
                    <button
                      onClick={() => removeItem(item.menuItem._id)}
                      className="ml-auto w-8 h-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all hover:scale-110"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Totals - Seulement sous-total */}
          <div className="p-4 border-t border-border bg-gradient-to-r from-muted/30 to-muted/50">
            <div className="flex justify-between items-center">
              <span className="font-semibold text-foreground">Sous-total</span>
              <span className="font-bold text-xl text-primary">{formatPrice(subtotal)}</span>
            </div>
          </div>

          {/* CTA - Afficher le bouton uniquement si hideButton=false */}
          {!hideButton && (
            <div className="p-4">
              <Link
                to="/cart"
                className="block w-full py-4 bg-gradient-to-r from-primary to-primary/80 text-primary-foreground text-center font-bold rounded-xl hover:shadow-lg hover:scale-105 active:scale-95 transition-all duration-300"
              >
                Commander 🚀
              </Link>
            </div>
          )}
        </>
      )}
    </div>
  );
};
