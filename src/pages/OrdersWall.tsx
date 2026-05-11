import { useState, useEffect, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Bell,
  RefreshCw,
  Maximize2,
  Minimize2,
  Volume2,
  VolumeX,
  Truck,
  CheckCircle2,
  Clock,
  Phone,
  MapPin,
  X,
  ChefHat,
} from 'lucide-react';
import { Order, OrderStatus, OrderStatusUpdate, DeliveryDriver } from '@/types';
import { cn } from '@/lib/utils';
import { playNotificationSound } from '@/lib/notification-sound';
import { toast } from '@/hooks/use-toast';
import { ordersService, deliveryService } from '@/api';
import {
  initSocket,
  joinRestaurantRoom,
  subscribeToNewOrders,
  subscribeToOrderUpdates,
  unsubscribeFromNewOrders,
  unsubscribeFromOrderUpdates,
} from '@/socket/socket';
import { useAuthStore } from '@/stores/authStore';
import { ThemeToggle } from '@/components/ThemeToggle';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';

/**
 * Wall view — Notification-style real-time order list.
 * Designed for a wall-mounted screen at the restaurant kiosk.
 *
 * Color codes (semantic tokens via Tailwind classes):
 *  - pending      → vert (nouvelle commande)
 *  - accepted     → orange (acceptée / en préparation)
 *  - ready        → bleu (prête, à attribuer)
 *  - delivering   → violet/indigo (en livraison)
 *  - delivered    → gris (terminée)
 *  - cancelled    → rouge (annulée)
 */

type StatusVisual = {
  label: string;
  emoji: string;
  bg: string; // bandeau arrière
  ring: string;
  dot: string;
  text: string;
};

const statusVisual: Record<OrderStatus, StatusVisual> = {
  pending: {
    label: 'NOUVELLE',
    emoji: '🟢',
    bg: 'bg-emerald-500/15 dark:bg-emerald-500/20 border-emerald-500/40',
    ring: 'ring-emerald-500/60',
    dot: 'bg-emerald-500',
    text: 'text-emerald-700 dark:text-emerald-300',
  },
  accepted: {
    label: 'EN PRÉPARATION',
    emoji: '🍳',
    bg: 'bg-amber-500/15 dark:bg-amber-500/20 border-amber-500/40',
    ring: 'ring-amber-500/60',
    dot: 'bg-amber-500',
    text: 'text-amber-700 dark:text-amber-300',
  },
  ready: {
    label: 'PRÊTE',
    emoji: '🎯',
    bg: 'bg-sky-500/15 dark:bg-sky-500/20 border-sky-500/40',
    ring: 'ring-sky-500/60',
    dot: 'bg-sky-500',
    text: 'text-sky-700 dark:text-sky-300',
  },
  delivering: {
    label: 'EN LIVRAISON',
    emoji: '🛵',
    bg: 'bg-indigo-500/15 dark:bg-indigo-500/20 border-indigo-500/40',
    ring: 'ring-indigo-500/60',
    dot: 'bg-indigo-500',
    text: 'text-indigo-700 dark:text-indigo-300',
  },
  delivered: {
    label: 'TERMINÉE',
    emoji: '✨',
    bg: 'bg-muted border-border opacity-70',
    ring: 'ring-muted-foreground/30',
    dot: 'bg-muted-foreground',
    text: 'text-muted-foreground',
  },
  cancelled: {
    label: 'ANNULÉE',
    emoji: '❌',
    bg: 'bg-destructive/10 border-destructive/30 opacity-80',
    ring: 'ring-destructive/40',
    dot: 'bg-destructive',
    text: 'text-destructive',
  },
};

// Fallback pour un statut inconnu
const defaultStatusVisual: StatusVisual = {
  label: 'INCONNU',
  emoji: '❓',
  bg: 'bg-gray-500/15 dark:bg-gray-500/20 border-gray-500/40',
  ring: 'ring-gray-500/60',
  dot: 'bg-gray-500',
  text: 'text-gray-700 dark:text-gray-300',
};

function timeAgo(dateString: string) {
  const diff = Date.now() - new Date(dateString).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "à l'instant";
  if (m < 60) return `il y a ${m} min`;
  const h = Math.floor(m / 60);
  if (h < 24) return `il y a ${h} h`;
  return new Date(dateString).toLocaleDateString('fr-TG');
}

function formatItems(order: Order): string {
  return order.items
    .map((it) => {
      const name = it.name || it.menuItem?.name || 'Article';
      return it.quantity > 1 ? `${it.quantity}× ${name}` : name;
    })
    .join(' + ');
}

const OrdersWall = () => {
  const { token, user } = useAuthStore();
  const [orders, setOrders] = useState<Order[]>([]);
  const [drivers, setDrivers] = useState<DeliveryDriver[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [assignFor, setAssignFor] = useState<Order | null>(null);
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const [filter, setFilter] = useState<OrderStatus | 'all'>('all');
  const soundEnabledRef = useRef(true);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  const fetchOrders = async () => {
    try {
      console.log('📥 OrdersWall: Fetching orders...');
      const response = await ordersService.getOrders();
      console.log('📥 OrdersWall: Response received:', response);
      const orders = response.data?.orders || [];
      
      // Log les statuts uniques pour debug
      const statuses = new Set(orders.map(o => o.status));
      console.log('📥 OrdersWall: Statuts trouvés:', Array.from(statuses));
      
      // Log les commandes avec statut invalide
      const invalidOrders = orders.filter(o => !['pending', 'accepted', 'ready', 'delivering', 'delivered', 'cancelled'].includes(o.status));
      if (invalidOrders.length > 0) {
        console.warn('⚠️ OrdersWall: Commandes avec statut invalide:', invalidOrders.map(o => ({ id: o._id, status: o.status })));
      }
      
      console.log('📥 OrdersWall: Orders set:', orders.length, 'orders');
      setOrders(orders);
    } catch (e) {
      console.error('❌ OrdersWall: Error fetching orders:', e);
      toast({ title: 'Erreur', description: 'Impossible de charger les commandes', variant: 'destructive' });
    }
  };

  const fetchDrivers = async () => {
    try {
      console.log('🚗 OrdersWall: Fetching drivers...');
      const response = await deliveryService.getDeliveryDrivers();
      console.log('🚗 OrdersWall: Drivers response:', response);
      const drivers = response.data.data?.deliveryDrivers || [];
      console.log('🚗 OrdersWall: Drivers set:', drivers.length, 'drivers');
      setDrivers(drivers);
    } catch (e) {
      console.error('❌ OrdersWall: Error fetching drivers:', e);
    }
  };

  useEffect(() => {
    fetchOrders();
    fetchDrivers();
  }, []);

  // Realtime
  useEffect(() => {
    if (!token) return;
    const ownerId = user?.id || user?._id;
    if (!ownerId) return;

    const socket = initSocket(token);

    const onConnect = () => joinRestaurantRoom(ownerId);
    if (socket.connected) joinRestaurantRoom(ownerId);
    else socket.on('connect', onConnect);

    const handleNewOrder = (order: Order) => {
      // Optimistically prepend for immediate feedback
      setOrders((prev) => [order, ...prev]);
      setHighlightId(order._id);
      setTimeout(() => setHighlightId((id) => (id === order._id ? null : id)), 6000);
      if (soundEnabledRef.current) playNotificationSound();
      toast({
        title: '🔔 Nouvelle commande !',
        description: `${order.customer?.name || 'Client'} — ${formatItems(order)}`,
      });
      // Also refetch orders to ensure list is in sync with backend (fixes cases
      // where the server returns a slightly different shape or ordering)
      fetchOrders();
    };

    const handleOrderUpdate = (data: OrderStatusUpdate) => {
      setOrders((prev) =>
        prev.map((o) => (o._id === data.orderId ? { ...o, status: data.status as OrderStatus } : o))
      );
    };

    subscribeToNewOrders(handleNewOrder);
    subscribeToOrderUpdates(handleOrderUpdate);

    return () => {
      socket.off('connect', onConnect);
      unsubscribeFromNewOrders(handleNewOrder);
      unsubscribeFromOrderUpdates(handleOrderUpdate);
    };
  }, [token, user]);

  // Force re-render every minute for "il y a X min"
  const [, setTick] = useState(0);
  useEffect(() => {
    const i = setInterval(() => setTick((t) => t + 1), 60000);
    return () => clearInterval(i);
  }, []);

  const handleStatusChange = async (orderId: string, newStatus: OrderStatus) => {
    try {
      await ordersService.updateOrderStatus(orderId, { status: newStatus });
      setOrders((prev) =>
        prev.map((o) => (o._id === orderId ? { ...o, status: newStatus } : o))
      );
      toast({ title: 'Statut mis à jour', description: statusVisual[newStatus].label });
    } catch (error) {
      const msg = error instanceof Error && 'response' in error
        ? (error as { response?: { data?: { message?: string } } }).response?.data?.message
        : 'Impossible de mettre à jour';
      toast({ title: 'Erreur', description: msg, variant: 'destructive' });
    }
  };

  const handleAssignDriver = async (driver: DeliveryDriver) => {
    if (!assignFor) return;
    const order = assignFor;
    try {
      await ordersService.assignDriver(order._id, driver._id);
      setOrders((prev) =>
        prev.map((o) =>
          o._id === order._id
            ? {
                ...o,
                status: 'delivering',
                deliveryDriver: { _id: driver._id, name: driver.name, phone: driver.phone },
              }
            : o
        )
      );
      toast({ title: '✅ Livreur attribué', description: `${driver.name} prend la commande` });
      setAssignFor(null);
    } catch (error) {
      // Fallback: marquer simplement "delivering"
      const status = (error as { response?: { status?: number } })?.response?.status;
      if (status === 404 || status === 405) {
        try {
          await ordersService.updateOrderStatus(order._id, { status: 'delivering' });
          setOrders((prev) =>
            prev.map((o) =>
              o._id === order._id
                ? {
                    ...o,
                    status: 'delivering',
                    deliveryDriver: { _id: driver._id, name: driver.name, phone: driver.phone },
                  }
                : o
            )
          );
          toast({
            title: 'Commande envoyée',
            description: `Confiée à ${driver.name} (mode manuel)`,
          });
          setAssignFor(null);
          return;
        } catch {
          // fall-through
        }
      }
      const msg = (error as { response?: { data?: { message?: string } } })?.response?.data?.message
        || "Impossible d'attribuer le livreur";
      toast({ title: 'Erreur', description: msg, variant: 'destructive' });
    }
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await Promise.all([fetchOrders(), fetchDrivers()]);
    setIsRefreshing(false);
  };

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      // ignore
    }
  };

  // Sort: actives en haut (par statut puis date), terminées en bas
  const sortedOrders = useMemo(() => {
    const order = ['pending', 'accepted', 'ready', 'delivering', 'delivered', 'cancelled'] as OrderStatus[];
    const rank = (s: OrderStatus) => order.indexOf(s);
    const filtered = filter === 'all' ? orders : orders.filter((o) => o.status === filter);
    return [...filtered].sort((a, b) => {
      const r = rank(a.status) - rank(b.status);
      if (r !== 0) return r;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [orders, filter]);

  const counts = useMemo(() => {
    return {
      pending: orders.filter((o) => o.status === 'pending').length,
      accepted: orders.filter((o) => o.status === 'accepted').length,
      ready: orders.filter((o) => o.status === 'ready').length,
      delivering: orders.filter((o) => o.status === 'delivering').length,
    };
  }, [orders]);

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/30">
      {/* Top bar */}
      <header className="sticky top-0 z-40 backdrop-blur-xl bg-background/80 border-b border-border">
        <div className="container mx-auto flex items-center justify-between h-14 px-4">
          <div className="flex items-center gap-3">
            <Link
              to="/dashboard"
              className="p-2 rounded-lg hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
              aria-label="Retour au dashboard"
            >
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <div className="flex items-center gap-2">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
              </span>
              <h1 className="font-bold text-lg text-foreground tracking-tight">
                Mur des commandes
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Pill label="Toutes" value={orders.length} color="bg-foreground" active={filter === 'all'} onClick={() => setFilter('all')} />
            <Pill label="Nouvelles" value={counts.pending} color="bg-emerald-500" active={filter === 'pending'} onClick={() => setFilter(filter === 'pending' ? 'all' : 'pending')} />
            <Pill label="En prépa" value={counts.accepted} color="bg-amber-500" active={filter === 'accepted'} onClick={() => setFilter(filter === 'accepted' ? 'all' : 'accepted')} />
            <Pill label="Prêtes" value={counts.ready} color="bg-sky-500" active={filter === 'ready'} onClick={() => setFilter(filter === 'ready' ? 'all' : 'ready')} />
            <Pill label="Livraison" value={counts.delivering} color="bg-indigo-500" active={filter === 'delivering'} onClick={() => setFilter(filter === 'delivering' ? 'all' : 'delivering')} />

            <ThemeToggle />
            <button
              onClick={() => setSoundEnabled((s) => !s)}
              className="ml-2 p-2 rounded-lg hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
              aria-label={soundEnabled ? 'Couper le son' : 'Activer le son'}
              title={soundEnabled ? 'Son activé' : 'Son coupé'}
            >
              {soundEnabled ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
            </button>
            <button
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="p-2 rounded-lg hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
              aria-label="Actualiser"
            >
              <RefreshCw className={cn('h-5 w-5', isRefreshing && 'animate-spin')} />
            </button>
            <button
              onClick={toggleFullscreen}
              className="p-2 rounded-lg hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
              aria-label="Plein écran"
              title="Plein écran"
            >
              {isFullscreen ? <Minimize2 className="h-5 w-5" /> : <Maximize2 className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Wall */}
      <main className="container mx-auto px-3 sm:px-6 py-6">
        {sortedOrders.length === 0 ? (
          <div className="text-center py-24">
            <Bell className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h2 className="text-xl font-semibold text-foreground">En attente de commandes</h2>
            <p className="text-muted-foreground mt-2">
              Les nouvelles commandes apparaîtront ici en temps réel.
            </p>
          </div>
        ) : (
          <ul className="space-y-4">
            {sortedOrders.map((order) => (
              <NotificationCard
                key={order._id}
                order={order}
                isNew={highlightId === order._id}
                onAccept={() => handleStatusChange(order._id, 'accepted')}
                onReady={() => handleStatusChange(order._id, 'ready')}
                onAssign={() => setAssignFor(order)}
                onComplete={() => handleStatusChange(order._id, 'delivered')}
                onCancel={() => handleStatusChange(order._id, 'cancelled')}
              />
            ))}
          </ul>
        )}
      </main>

      {/* Driver assignment dialog */}
      <Dialog open={!!assignFor} onOpenChange={(o) => !o && setAssignFor(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Attribuer à un livreur</DialogTitle>
            <DialogDescription>
              {assignFor
                ? `Commande #${assignFor.orderNumber} — ${assignFor.customer?.name || 'Client'}`
                : ''}
            </DialogDescription>
          </DialogHeader>

          {drivers.length === 0 ? (
            <div className="text-center py-8">
              <Truck className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
              <p className="text-sm text-muted-foreground">
                Aucun livreur enregistré. Ajoutez-en depuis le dashboard.
              </p>
            </div>
          ) : (
            <div className="space-y-2 max-h-[60vh] overflow-y-auto">
              {drivers.map((d) => (
                <button
                  key={d._id}
                  onClick={() => handleAssignDriver(d)}
                  className="w-full flex items-center justify-between gap-3 p-3 rounded-xl border border-border bg-card hover:bg-muted transition-colors text-left"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-10 w-10 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold shrink-0">
                      {d.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-foreground truncate">{d.name}</p>
                      <p className="text-xs text-muted-foreground flex items-center gap-1">
                        <Phone className="h-3 w-3" />
                        {d.phone}
                      </p>
                    </div>
                  </div>
                  <Truck className="h-5 w-5 text-primary shrink-0" />
                </button>
              ))}
            </div>
          )}

          <p className="text-xs text-muted-foreground pt-2 border-t border-border">
            💡 Astuce : si vous ne souhaitez pas attribuer manuellement, marquez simplement la
            commande comme « Prête » — les livreurs disponibles la verront et pourront la prendre
            eux-mêmes.
          </p>
        </DialogContent>
      </Dialog>
    </div>
  );
};

const Pill = ({ label, value, color, active, onClick }: { label: string; value: number; color: string; active?: boolean; onClick?: () => void }) => (
  <button
    onClick={onClick}
    className={cn(
      'hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs transition-all active:scale-95',
      active ? 'bg-foreground text-background ring-2 ring-foreground/30' : 'bg-muted hover:bg-muted/70'
    )}
  >
    <span className={cn('h-2 w-2 rounded-full', color)} />
    <span className={active ? 'opacity-80' : 'text-muted-foreground'}>{label}</span>
    <span className={cn('font-bold', !active && 'text-foreground')}>{value}</span>
  </button>
);

interface NotifProps {
  order: Order;
  isNew: boolean;
  onAccept: () => void;
  onReady: () => void;
  onAssign: () => void;
  onComplete: () => void;
  onCancel: () => void;
}

const NotificationCard = ({
  order,
  isNew,
  onAccept,
  onReady,
  onAssign,
  onComplete,
  onCancel,
}: NotifProps) => {
  const v = statusVisual[order.status] || defaultStatusVisual;
  const isDone = order.status === 'delivered' || order.status === 'cancelled';

  return (
    <li
      className={cn(
        'group relative rounded-2xl border backdrop-blur-md p-5 sm:p-6 transition-all duration-300',
        v.bg,
        isNew && 'ring-4 ring-offset-2 ring-offset-background animate-pulse',
        isNew && v.ring
      )}
    >
      {/* status bar */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <span className={cn('h-2.5 w-2.5 rounded-full', v.dot)} />
          <span className={cn('text-xs font-bold tracking-wider', v.text)}>
            {v.emoji} {v.label}
          </span>
          <span className="text-xs text-muted-foreground">· #{order.orderNumber}</span>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Clock className="h-3.5 w-3.5" />
          {timeAgo(order.createdAt)}
        </div>
      </div>

      {/* main message — iOS notification style */}
      <p className={cn('text-base sm:text-lg leading-snug', isDone && 'text-muted-foreground')}>
        <span className="font-bold text-foreground">
          {order.customer?.name || 'Client'}
        </span>{' '}
        <span className="text-muted-foreground">a commandé&nbsp;:</span>{' '}
        <span className="font-semibold text-foreground">{formatItems(order)}</span>
      </p>

      {/* meta */}
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
        {order.customer?.phone && (
          <a
            href={`tel:${order.customer.phone}`}
            className="flex items-center gap-1 hover:text-primary"
            onClick={(e) => e.stopPropagation()}
          >
            <Phone className="h-3.5 w-3.5" />
            {order.customer.phone}
          </a>
        )}
        <span className="flex items-center gap-1">
          <MapPin className="h-3.5 w-3.5" />
          {order.deliveryAddress.landmark}
          {order.deliveryAddress.zone ? ` · ${order.deliveryAddress.zone}` : ''}
        </span>
        <span className="font-semibold text-foreground">
          {new Intl.NumberFormat('fr-TG').format(order.totalAmount)} FCFA
        </span>
        {order.deliveryDriver && (
          <span className="flex items-center gap-1 text-indigo-600 dark:text-indigo-400 font-medium">
            <Truck className="h-3.5 w-3.5" />
            {order.deliveryDriver.name}
          </span>
        )}
      </div>

      {/* actions */}
      {!isDone && (
        <div className="mt-3 flex flex-wrap gap-2">
          {order.status === 'pending' && (
            <>
              <ActionBtn onClick={onAccept} variant="primary" icon={<ChefHat className="h-4 w-4" />}>
                Prévenir la cuisine
              </ActionBtn>
              <ActionBtn onClick={onCancel} variant="ghost-danger" icon={<X className="h-4 w-4" />}>
                Refuser
              </ActionBtn>
            </>
          )}

          {order.status === 'accepted' && (
            <ActionBtn onClick={onReady} variant="primary" icon={<CheckCircle2 className="h-4 w-4" />}>
              C'est prêt
            </ActionBtn>
          )}

          {order.status === 'ready' && (
            <ActionBtn onClick={onAssign} variant="primary" icon={<Truck className="h-4 w-4" />}>
              Attribuer à un livreur
            </ActionBtn>
          )}

          {order.status === 'delivering' && (
            <ActionBtn onClick={onComplete} variant="primary" icon={<CheckCircle2 className="h-4 w-4" />}>
              Marquer livrée
            </ActionBtn>
          )}
        </div>
      )}
    </li>
  );
};

const ActionBtn = ({
  children,
  onClick,
  variant,
  icon,
}: {
  children: React.ReactNode;
  onClick: () => void;
  variant: 'primary' | 'ghost-danger';
  icon?: React.ReactNode;
}) => (
  <button
    onClick={onClick}
    className={cn(
      'inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold transition-all active:scale-95',
      variant === 'primary' &&
        'bg-foreground text-background hover:bg-foreground/90 shadow-sm',
      variant === 'ghost-danger' &&
        'bg-transparent text-destructive hover:bg-destructive/10'
    )}
  >
    {icon}
    {children}
  </button>
);

export default OrdersWall;
