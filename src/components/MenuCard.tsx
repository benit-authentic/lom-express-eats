import { Plus, Clock } from 'lucide-react';
import { MenuItem } from '@/types';
import { useCartStore } from '@/stores/cartStore';
import { useAuthStore } from '@/stores/authStore';
import { useNavigate } from 'react-router-dom';
import { toast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

interface MenuCardProps {
  item: MenuItem;
  className?: string;
}

export const MenuCard = ({ item, className }: MenuCardProps) => {
  const navigate = useNavigate();
  const addItem = useCartStore((state) => state.addItem);
  const cartItems = useCartStore((state) => state.items);
  const { isAuthenticated } = useAuthStore();
  
  const quantityInCart = cartItems.find(
    (cartItem) => cartItem.menuItem._id === item._id
  )?.quantity || 0;

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('fr-TG', {
      style: 'decimal',
      minimumFractionDigits: 0,
    }).format(price) + ' FCFA';
  };

  const handleAddToCart = () => {
    if (!isAuthenticated) {
      toast({
        title: 'Connexion requise',
        description: 'Connectez-vous pour commander',
        variant: 'destructive',
      });
      navigate('/login');
      return;
    }
    
    addItem(item);
    toast({
      title: 'Ajouté au panier',
      description: `${item.name} ajouté`,
    });
  };

  return (
    <div
      className={cn(
        "card-elevated overflow-hidden group hover:shadow-2xl transition-all duration-300 flex flex-col",
        !item.isAvailable && "opacity-60",
        className
      )}
    >
      {/* Image */}
      <div className="relative aspect-[16/10] overflow-hidden bg-gradient-to-br from-muted to-muted/50 shrink-0">
        {item.imageUrl ? (
          <img
            src={item.imageUrl}
            alt={item.name}
            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-5xl">
            🍽️
          </div>
        )}
        
        {/* Featured badge */}
        {item.isFeatured && (
          <div className="absolute top-3 left-3 px-3 py-1.5 bg-gradient-to-r from-amber-500 to-orange-500 text-white text-xs font-bold rounded-full shadow-lg animate-bounce-soft">
            ⭐ Populaire
          </div>
        )}
        
        {/* Unavailable overlay */}
        {!item.isAvailable && (
          <div className="absolute inset-0 bg-background/80 flex items-center justify-center backdrop-blur-sm">
            <span className="px-4 py-2 bg-muted/90 rounded-full text-sm font-semibold text-muted-foreground border border-border">
              Indisponible
            </span>
          </div>
        )}
        
        {/* Gradient overlay on hover */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
      </div>

      {/* Content */}
      <div className="p-5 space-y-3.5 flex-1 flex flex-col">
        {/* Category */}
        <span className="inline-block text-xs font-bold text-primary/80 uppercase tracking-wider bg-primary/10 px-2 py-1 rounded-lg w-fit">
          {item.category}
        </span>
        
        {/* Name */}
        <h3 className="font-bold text-lg text-foreground line-clamp-2 group-hover:text-primary transition-colors min-h-[3.5rem]">
          {item.name}
        </h3>
        
        {/* Description */}
        <p className="text-sm text-muted-foreground line-clamp-2 leading-relaxed min-h-[2.5rem] flex-1">
          {item.description}
        </p>

        {/* Prep time */}
        {item.preparationTime && (
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground bg-muted/50 px-2 py-1 rounded-lg w-fit">
            <Clock className="h-3.5 w-3.5" />
            <span className="font-medium">{item.preparationTime} min</span>
          </div>
        )}

        {/* Price & Add button */}
        <div className="flex flex-col gap-3 pt-2 mt-auto">
          <div className="text-xl font-bold text-primary">
            {formatPrice(item.price)}
          </div>
          
          {item.isAvailable && (
            <button
              onClick={handleAddToCart}
              className={cn(
                "relative flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-sm transition-all duration-300 w-full",
                "bg-gradient-to-r from-primary to-primary/80 text-primary-foreground",
                "hover:shadow-lg hover:scale-105 active:scale-95",
                "group/button"
              )}
            >
              <Plus className="h-4 w-4 transition-transform group-hover/button:rotate-90" />
              <span>Ajouter au panier</span>
              
              {quantityInCart > 0 && (
                <span className="absolute -top-2 -right-2 min-w-[20px] h-5 px-1 bg-white text-primary text-xs font-bold rounded-full flex items-center justify-center shadow-md animate-pulse">
                  {quantityInCart}
                </span>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
