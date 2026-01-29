import { Clock, MapPin, Phone, ChevronRight } from 'lucide-react';
import { Order, OrderStatus } from '@/types';
import { cn } from '@/lib/utils';

interface OrderCardProps {
  order: Order;
  onStatusChange?: (orderId: string, newStatus: OrderStatus) => void;
  showActions?: boolean;
  onClick?: () => void;
}

const statusConfig: Record<OrderStatus, { label: string; class: string; icon: string }> = {
  pending: { label: 'En attente', class: 'status-pending', icon: '⏳' },
  confirmed: { label: 'Confirmée', class: 'status-confirmed', icon: '✅' },
  preparing: { label: 'En préparation', class: 'status-preparing', icon: '👨‍🍳' },
  delivering: { label: 'En livraison', class: 'status-delivering', icon: '🛵' },
  delivered: { label: 'Livrée', class: 'status-delivered', icon: '✨' },
  cancelled: { label: 'Annulée', class: 'status-cancelled', icon: '❌' },
};

const nextStatus: Record<OrderStatus, OrderStatus | null> = {
  pending: 'confirmed',
  confirmed: 'preparing',
  preparing: 'delivering',
  delivering: 'delivered',
  delivered: null,
  cancelled: null,
};

export const OrderCard = ({ order, onStatusChange, showActions = false, onClick }: OrderCardProps) => {
  const status = statusConfig[order.status];
  const next = nextStatus[order.status];

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('fr-TG').format(price) + ' FCFA';
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('fr-TG', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div
      className={cn(
        "card-elevated p-4 space-y-4",
        onClick && "cursor-pointer"
      )}
      onClick={onClick}
    >
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-bold text-foreground">{order.orderNumber}</span>
            <span className={cn("status-badge", status.class)}>
              {status.icon} {status.label}
            </span>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            <Clock className="inline h-3.5 w-3.5 mr-1" />
            {formatDate(order.createdAt)}
          </p>
        </div>
        
        {onClick && (
          <ChevronRight className="h-5 w-5 text-muted-foreground" />
        )}
      </div>

      {/* Items summary */}
      <div className="space-y-2">
        {order.items.slice(0, 3).map((item, index) => (
          <div key={index} className="flex items-center justify-between text-sm">
            <span className="text-foreground">
              {item.quantity}x {item.menuItem.name}
            </span>
            <span className="text-muted-foreground">
              {formatPrice(item.price * item.quantity)}
            </span>
          </div>
        ))}
        {order.items.length > 3 && (
          <p className="text-sm text-muted-foreground">
            +{order.items.length - 3} autre(s) article(s)
          </p>
        )}
      </div>

      {/* Customer & Address */}
      <div className="pt-3 border-t border-border space-y-2">
        <div className="flex items-center gap-2 text-sm">
          <Phone className="h-4 w-4 text-muted-foreground" />
          <span className="font-medium">{order.customer.name}</span>
          <span className="text-muted-foreground">{order.customer.phone}</span>
        </div>
        <div className="flex items-start gap-2 text-sm">
          <MapPin className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
          <span className="text-muted-foreground">
            {order.deliveryAddress.landmark}, {order.deliveryAddress.zone}
          </span>
        </div>
      </div>

      {/* Total & Actions */}
      <div className="flex items-center justify-between pt-3 border-t border-border">
        <div>
          <p className="text-sm text-muted-foreground">Total</p>
          <p className="text-xl font-bold text-foreground">
            {formatPrice(order.totalAmount)}
          </p>
        </div>

        {showActions && next && onStatusChange && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onStatusChange(order._id, next);
            }}
            className={cn(
              "px-4 py-2.5 rounded-xl font-semibold transition-all",
              "bg-primary text-primary-foreground hover:bg-primary/90",
              "active:scale-95"
            )}
          >
            {statusConfig[next].icon} {statusConfig[next].label}
          </button>
        )}
      </div>
    </div>
  );
};
