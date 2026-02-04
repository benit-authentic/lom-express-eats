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
          "flex items-center gap-3 px-5 py-3.5 rounded-2xl",
          "bg-primary text-primary-foreground font-semibold",
          "shadow-primary transition-all duration-200",
          "hover:scale-105 active:scale-95",
          totalItems === 0 && "hidden",
          className
        )}
      >
        <div className="relative">
          <ShoppingBag className="h-6 w-6" />
          <span className="absolute -top-2 -right-2 w-5 h-5 bg-secondary text-secondary-foreground text-xs font-bold rounded-full flex items-center justify-center">
            {totalItems}
          </span>
        </div>
        <span>{formatPrice(total)}</span>
      </Link>
    );
  }

  return (
    <div className={cn("bg-card rounded-2xl shadow-medium overflow-hidden", className)}>
      {/* Header */}
      <div className="p-4 border-b border-border">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-primary" />
            <h2 className="font-bold text-lg">Votre panier</h2>
            <span className="px-2 py-0.5 bg-muted rounded-full text-sm text-muted-foreground">
              {totalItems} article{totalItems > 1 ? 's' : ''}
            </span>
          </div>
          
          {totalItems > 0 && (
            <button
              onClick={clearCart}
              className="text-sm text-muted-foreground hover:text-destructive transition-colors"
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
        <>
          <div className="p-4 space-y-4 max-h-[300px] overflow-y-auto scrollbar-hide">
            {items.map((item) => (
              <div key={item.menuItem._id} className="flex gap-3">
                {/* Image */}
                <div className="w-16 h-16 rounded-xl overflow-hidden bg-muted shrink-0">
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
                  <h4 className="font-medium text-foreground truncate">
                    {item.menuItem.name}
                  </h4>
                  <p className="text-sm text-primary font-semibold">
                    {formatPrice(item.menuItem.price)}
                  </p>
                  
                  {/* Quantity controls */}
                  <div className="flex items-center gap-2 mt-2">
                    <button
                      onClick={() => updateQuantity(item.menuItem._id, item.quantity - 1)}
                      className="w-7 h-7 rounded-lg bg-muted flex items-center justify-center hover:bg-muted/80 transition-colors"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="font-medium w-6 text-center">{item.quantity}</span>
                    <button
                      onClick={() => updateQuantity(item.menuItem._id, item.quantity + 1)}
                      className="w-7 h-7 rounded-lg bg-muted flex items-center justify-center hover:bg-muted/80 transition-colors"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => removeItem(item.menuItem._id)}
                      className="ml-auto w-7 h-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Totals - Seulement sous-total */}
          <div className="p-4 border-t border-border bg-muted/30">
            <div className="flex justify-between">
              <span className="font-medium text-foreground">Sous-total</span>
              <span className="font-bold text-lg text-foreground">{formatPrice(subtotal)}</span>
            </div>
          </div>

          {/* CTA - Afficher le bouton uniquement si hideButton=false */}
          {!hideButton && (
            <div className="p-4">
              <Link
                to="/cart"
                className="block w-full py-3.5 bg-primary text-primary-foreground text-center font-semibold rounded-xl hover:bg-primary/90 transition-colors"
              >
                Commander
              </Link>
            </div>
          )}
        </>
      )}
    </div>
  );
};
