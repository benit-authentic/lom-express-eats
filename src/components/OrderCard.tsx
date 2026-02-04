import { Clock, MapPin, Phone, ChevronRight, FileText, Loader2 } from 'lucide-react';
import { Order, OrderStatus } from '@/types';
import { cn } from '@/lib/utils';
import { adminService } from '@/api';
import { toast } from '@/hooks/use-toast';
import { useState } from 'react';

interface OrderCardProps {
  order: Order;
  onStatusChange?: (orderId: string, newStatus: OrderStatus) => void;
  showActions?: boolean;
  onClick?: () => void;
  isClientView?: boolean;  // Nouveau: pour affichage simplifié côté client
}

const statusConfig: Record<OrderStatus, { label: string; class: string; icon: string }> = {
  pending: { label: 'En attente', class: 'status-pending', icon: '⏳' },
  accepted: { label: 'Acceptée', class: 'status-accepted', icon: '✅' },
  preparing: { label: 'En préparation', class: 'status-preparing', icon: '👨‍🍳' },
  delivering: { label: 'En livraison', class: 'status-delivering', icon: '🛵' },
  delivered: { label: 'Livrée', class: 'status-delivered', icon: '✨' },
  cancelled: { label: 'Annulée', class: 'status-cancelled', icon: '❌' },
};

const nextStatus: Record<OrderStatus, OrderStatus | null> = {
  pending: 'accepted',
  accepted: 'preparing',
  preparing: 'delivering',
  delivering: 'delivered',
  delivered: null,
  cancelled: null,
};

export const OrderCard = ({ order, onStatusChange, showActions = false, onClick, isClientView = false }: OrderCardProps) => {
  const [isExporting, setIsExporting] = useState(false);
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

  const handleExportPDF = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsExporting(true);
    try {
      await adminService.generateOrderPDF(order._id);
      toast({
        title: 'PDF téléchargé',
        description: `Commande ${order.orderNumber} exportée`,
      });
    } catch (error) {
      toast({
        title: 'Erreur',
        description: 'Impossible de générer le PDF',
        variant: 'destructive',
      });
    } finally {
      setIsExporting(false);
    }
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
      <div className="space-y-2 bg-muted/30 rounded-xl p-3">
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
          Articles commandés
        </p>
        {order.items.slice(0, 3).map((item, index) => (
          <div key={index} className="flex items-center justify-between text-sm bg-background/50 rounded-lg px-3 py-2">
            <span className="text-foreground font-medium">
              <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-primary/10 text-primary text-xs font-bold mr-2">
                {item.quantity}
              </span>
              {item.name || item.menuItem?.name || 'Article'}
            </span>
            <span className="text-foreground font-semibold">
              {formatPrice(item.price * item.quantity)}
            </span>
          </div>
        ))}
        {order.items.length > 3 && (
          <p className="text-sm text-muted-foreground text-center pt-1">
            +{order.items.length - 3} autre(s) article(s)
          </p>
        )}
      </div>

      {/* Customer & Address */}
      <div className="pt-3 border-t border-border space-y-3">
        {/* Afficher les infos client seulement pour l'admin/restaurant */}
        {!isClientView && order.customer && (
          <div className="flex items-center gap-2 text-sm bg-muted/20 rounded-lg px-3 py-2">
            <Phone className="h-4 w-4 text-primary" />
            <div className="flex items-center gap-2">
              <span className="font-semibold text-foreground">{order.customer.name}</span>
              <span className="text-muted-foreground">•</span>
              <a 
                href={`tel:${order.customer.phone}`}
                className="text-primary font-medium hover:underline"
                onClick={(e) => e.stopPropagation()}
              >
                {order.customer.phone}
              </a>
            </div>
          </div>
        )}
        
        {/* Adresse de livraison (pour tous) */}
        <div className="flex items-start gap-2 text-sm">
          <MapPin className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
          <div>
            <p className="text-foreground font-medium">{order.deliveryAddress.landmark}</p>
            {order.deliveryAddress.zone && (
              <p className="text-muted-foreground text-xs">{order.deliveryAddress.zone}</p>
            )}
          </div>
        </div>
      </div>

      {/* Total & Actions */}
      <div className="flex items-center justify-between pt-3 border-t border-border">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span>Sous-total:</span>
            <span className="font-medium">{formatPrice(order.subtotal)}</span>
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span>Livraison:</span>
            <span className="font-medium">{formatPrice(order.deliveryFee)}</span>
          </div>
          <div className="pt-1">
            <p className="text-xs text-muted-foreground">Total</p>
            <p className="text-xl font-bold text-foreground">
              {formatPrice(order.totalAmount)}
            </p>
          </div>
        </div>

        <div className="flex gap-2">
          {showActions && (
            <button
              onClick={handleExportPDF}
              disabled={isExporting}
              className="p-2.5 bg-muted hover:bg-muted/80 rounded-xl transition-colors disabled:opacity-50"
              title="Exporter en PDF"
            >
              {isExporting ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <FileText className="h-5 w-5" />
              )}
            </button>
          )}
          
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
    </div>
  );
};
