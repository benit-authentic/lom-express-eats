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
        "card-elevated overflow-hidden group",
        !item.isAvailable && "opacity-60",
        className
      )}
    >
      {/* Image */}
      <div className="relative aspect-[4/3] overflow-hidden bg-muted">
        {item.imageUrl ? (
          <img
            src={item.imageUrl}
            alt={item.name}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-4xl">
            🍽️
          </div>
        )}
        
        {/* Featured badge */}
        {item.isFeatured && (
          <div className="absolute top-3 left-3 px-2.5 py-1 bg-primary text-primary-foreground text-xs font-bold rounded-full">
            ⭐ Populaire
          </div>
        )}
        
        {/* Unavailable overlay */}
        {!item.isAvailable && (
          <div className="absolute inset-0 bg-background/80 flex items-center justify-center">
            <span className="px-4 py-2 bg-muted rounded-full text-sm font-medium text-muted-foreground">
              Indisponible
            </span>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-4 space-y-3">
        {/* Category */}
        <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
          {item.category}
        </span>
        
        {/* Name */}
        <h3 className="font-bold text-lg text-foreground line-clamp-1">
          {item.name}
        </h3>
        
        {/* Description */}
        <p className="text-sm text-muted-foreground line-clamp-2">
          {item.description}
        </p>

        {/* Prep time */}
        {item.preparationTime && (
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Clock className="h-3.5 w-3.5" />
            <span>{item.preparationTime} min</span>
          </div>
        )}

        {/* Price & Add button */}
        <div className="flex items-center justify-between pt-2">
          <span className="text-xl font-bold text-primary">
            {formatPrice(item.price)}
          </span>
          
          {item.isAvailable && (
            <button
              onClick={handleAddToCart}
              className={cn(
                "relative flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-semibold transition-all duration-200",
                "bg-primary text-primary-foreground hover:bg-primary/90",
                "active:scale-95"
              )}
            >
              <Plus className="h-4 w-4" />
              <span>Ajouter</span>
              
              {quantityInCart > 0 && (
                <span className="absolute -top-2 -right-2 w-5 h-5 bg-secondary text-secondary-foreground text-xs font-bold rounded-full flex items-center justify-center">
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
