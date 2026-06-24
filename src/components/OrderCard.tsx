import { Clock, MapPin, Phone, ChevronRight, FileText, Loader2, Truck } from 'lucide-react';
import { Order, OrderStatus } from '@/types';
import { cn } from '@/lib/utils';
import { adminService } from '@/api';
import { toast } from '@/hooks/use-toast';
import { useState } from 'react';

interface OrderCardProps {
  order: Order;
  onStatusChange?: (orderId: string, newStatus: OrderStatus) => void;
  onAssignDriver?: (orderId: string) => void;
  showActions?: boolean;
  onClick?: () => void;
  isClientView?: boolean;
}

const statusConfig: Record<OrderStatus, { label: string; class: string; icon: string }> = {
  pending: { label: 'En attente', class: 'status-pending', icon: '⏳' },
  ready: { label: 'Prête', class: 'status-ready', icon: '✅' },
  delivering: { label: 'En livraison', class: 'status-delivering', icon: '🛵' },
  delivered: { label: 'Livrée', class: 'status-delivered', icon: '✨' },
  cancelled: { label: 'Annulée', class: 'status-cancelled', icon: '❌' },
};

const nextStatus: Record<OrderStatus, OrderStatus | null> = {
  pending: null,
  ready: null,
  delivering: 'delivered',
  delivered: null,
  cancelled: null,
};

interface OrderCardProps {
  order: Order;
  onStatusChange?: (orderId: string, newStatus: OrderStatus) => void;
  onMarkReady?: (orderId: string) => void;
  onAssignDriver?: (orderId: string) => void;
  showActions?: boolean;
  onClick?: () => void;
  isClientView?: boolean;
}

export const OrderCard = ({ order, onStatusChange, onMarkReady, onAssignDriver, showActions = false, onClick, isClientView = false }: OrderCardProps) => {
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
        "card-elevated p-0 space-y-0 overflow-hidden transition-all duration-300 hover:shadow-xl border border-border",
        onClick && "cursor-pointer hover:-translate-y-1 hover:border-primary/50"
      )}
      onClick={onClick}
    >
      {/* Header */}
      <div className="flex items-start justify-between p-4 pb-3 bg-gradient-to-r from-primary/5 to-primary/10">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-bold text-lg text-foreground">#{order.orderNumber}</span>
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
      <div className="space-y-2 bg-muted/30 rounded-none p-4">
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
          Articles commandés
        </p>
        {order.items.slice(0, 3).map((item, index) => (
          <div key={index} className="flex items-center justify-between text-sm bg-background/50 rounded-lg px-3 py-2.5 hover:bg-background transition-colors">
            <span className="text-foreground font-medium">
              <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-primary/10 text-primary text-xs font-bold mr-2">
                {item.quantity}
              </span>
              {item.name || item.menuItem?.name || 'Article'}
            </span>
            <span className="text-primary font-bold">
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
      <div className="p-4 pt-3 border-t border-border/50 space-y-3">
        {/* Afficher les infos client seulement pour l'admin/restaurant */}
        {!isClientView && order.customer && (
          <div className="flex items-center gap-2 text-sm bg-muted/30 rounded-lg px-3 py-2.5">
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
          <MapPin className="h-4 w-4 text-primary shrink-0 mt-0.5" />
          <div>
            <p className="text-foreground font-medium">{order.deliveryAddress.landmark}</p>
            {order.deliveryAddress.zone && (
              <p className="text-muted-foreground text-xs mt-0.5">{order.deliveryAddress.zone}</p>
            )}
          </div>
        </div>

        {!isClientView && order.deliveryDriver && (
          <div className="flex items-center gap-2 text-sm bg-indigo-500/10 rounded-lg px-3 py-2.5">
            <Truck className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <span className="font-medium text-foreground">{order.deliveryDriver.name}</span>
            <span className="text-muted-foreground">•</span>
            <a
              href={`tel:${order.deliveryDriver.phone}`}
              className="text-primary font-medium hover:underline"
              onClick={(e) => e.stopPropagation()}
            >
              {order.deliveryDriver.phone}
            </a>
          </div>
        )}
      </div>

      {/* Total & Actions */}
      <div className="flex items-center justify-between p-4 pt-3 bg-muted/30 border-t border-border">
        <div className="space-y-1">
          <div className="flex items-center gap-4 text-xs text-muted-foreground">
            <span>Sous-total: <span className="font-semibold text-foreground">{formatPrice(order.subtotal)}</span></span>
            <span>Livraison: <span className="font-semibold text-foreground">{formatPrice(order.deliveryFee)}</span></span>
          </div>
          <div className="pt-1">
            <p className="text-2xl font-bold text-primary">
              {formatPrice(order.totalAmount)}
            </p>
          </div>
        </div>

        <div className="flex gap-2 flex-wrap justify-end">
          {showActions && (
            <button
              onClick={handleExportPDF}
              disabled={isExporting}
              className="p-2.5 bg-muted hover:bg-muted/80 hover:scale-110 rounded-xl transition-all disabled:opacity-50"
              title="Exporter en PDF"
            >
              {isExporting ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <FileText className="h-5 w-5" />
              )}
            </button>
          )}
          
          {/* Boutons pour les commandes en attente */}
          {showActions && order.status === 'pending' && (
            <>
              {onMarkReady && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onMarkReady(order._id);
                  }}
                  className={cn(
                    "px-4 py-2.5 rounded-xl font-bold transition-all",
                    "bg-gradient-to-r from-blue-600 to-blue-500 text-white",
                    "hover:shadow-lg hover:scale-105 active:scale-95",
                    "flex items-center gap-2"
                  )}
                >
                  ✅ Marquer prêt
                </button>
              )}
              {onAssignDriver && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onAssignDriver(order._id);
                  }}
                  className={cn(
                    "px-4 py-2.5 rounded-xl font-bold transition-all",
                    "bg-gradient-to-r from-green-600 to-green-500 text-white",
                    "hover:shadow-lg hover:scale-105 active:scale-95",
                    "flex items-center gap-2"
                  )}
                >
                  <Truck className="h-4 w-4" />
                  Attribuer livreur
                </button>
              )}
            </>
          )}

          {/* Boutons pour les commandes prêtes */}
          {showActions && order.status === 'ready' && !order.assignedDriver && onAssignDriver && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onAssignDriver(order._id);
              }}
              className={cn(
                "px-4 py-2.5 rounded-xl font-bold transition-all",
                "bg-gradient-to-r from-green-600 to-green-500 text-white",
                "hover:shadow-lg hover:scale-105 active:scale-95",
                "flex items-center gap-2"
              )}
            >
              <Truck className="h-4 w-4" />
              Attribuer livreur
            </button>
          )}

          {/* Bouton "Marquer livrée" pour les commandes en livraison */}
          {showActions && next && onStatusChange && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onStatusChange(order._id, next);
              }}
              className={cn(
                "px-5 py-2.5 rounded-xl font-bold transition-all",
                "bg-gradient-to-r from-primary to-primary/80 text-primary-foreground",
                "hover:shadow-lg hover:scale-105 active:scale-95",
                "flex items-center gap-2"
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
