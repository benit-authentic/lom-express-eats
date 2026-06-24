import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Package, Loader2, RefreshCw } from 'lucide-react';
import { OrderCard } from '@/components/OrderCard';
import ClientOrderTracking from '@/components/ClientOrderTracking';
import { Order, OrderStatus } from '@/types';
import { ordersService } from '@/api';
import { toast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { normalizeOrders } from '@/lib/orders';
import { playNotificationSound } from '@/lib/notification-sound';
import { subscribeToOrderUpdates, unsubscribeFromOrderUpdates, initSocket, joinCustomerRoom } from '@/socket/socket';
import { useAuthStore } from '@/stores/authStore';
import { ThemeToggle } from '@/components/ThemeToggle';

const MyOrders = () => {
  const { token, user } = useAuthStore();
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<'active' | 'completed'>('active');

  const fetchOrders = async () => {
    try {
      const response = await ordersService.getMyOrders();
      setOrders(normalizeOrders(response.data.orders || []));
    } catch (error) {
      console.error('Error fetching orders:', error);
      toast({
        title: 'Erreur',
        description: 'Impossible de charger vos commandes',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  // WebSocket pour mises à jour temps réel
  useEffect(() => {
    console.log('🔍 WebSocket useEffect triggered');
    console.log('🔍 Token:', token ? 'EXISTS' : 'MISSING');
    console.log('🔍 User:', user);
    console.log('🔍 User ID:', user?.id || user?._id);
    
    if (!token) {
      console.warn('⚠️ No token, skipping WebSocket initialization');
      return;
    }

    const userId = user?.id || user?._id;
    if (!userId) {
      console.warn('⚠️ No user ID, skipping WebSocket initialization');
      return;
    }

    console.log('🔌 Initializing WebSocket for client...');
    const socket = initSocket(token);
    console.log('🔌 Socket instance:', socket);
    
    console.log('👤 User ID to join room:', userId);

    const handleOrderUpdate = (data: { orderId: string; status: string }) => {
      console.log('🔔 Order update received:', data);
      
      // Jouer le son de notification
      playNotificationSound();
      
      // Mettre à jour le statut de la commande dans la liste
      setOrders((prev) => {
        const updated = prev.map((o) => {
          if (o._id === data.orderId) {
            return { ...o, status: data.status as OrderStatus };
          }
          return o;
        });
        
        // Trouver la commande pour afficher son numéro dans le toast
        const order = updated.find(o => o._id === data.orderId);
        if (order) {
          toast({
            title: '🔔 Commande mise à jour',
            description: `Votre commande ${order.orderNumber} est maintenant ${getStatusLabel(data.status)}`,
          });
        }
        
        return updated;
      });
    };

    // Attendre que le socket soit connecté avant de rejoindre la room
    const onConnect = () => {
      console.log('✅ Socket connected, joining customer room...');
      console.log('👤 Joining room for user:', userId);
      joinCustomerRoom(userId);
    };

    // Si déjà connecté, rejoindre immédiatement
    if (socket.connected) {
      console.log('✅ Socket already connected, joining customer room...');
      console.log('👤 Joining room for user:', userId);
      joinCustomerRoom(userId);
    } else {
      // Sinon, attendre la connexion
      console.log('⏳ Waiting for socket connection...');
      socket.on('connect', onConnect);
    }

    subscribeToOrderUpdates(handleOrderUpdate);

    return () => {
      socket.off('connect', onConnect);
      unsubscribeFromOrderUpdates(handleOrderUpdate);
    };
  }, [token, user]); // Ajouter user comme dépendance

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await fetchOrders();
  };

  const getStatusLabel = (status: string) => {
    const labels: Record<string, string> = {
      pending: 'en attente',
      accepted: 'acceptée',
      ready: 'prête',
      delivering: 'en livraison',
      delivered: 'livrée',
      cancelled: 'annulée',
    };
    return labels[status] || status;
  };

  const activeOrders = orders.filter((o) =>
    ['pending', 'accepted', 'ready', 'delivering'].includes(o.status)
  );
  const completedOrders = orders.filter((o) =>
    ['delivered', 'cancelled'].includes(o.status)
  );

  const displayedOrders = activeTab === 'active' ? activeOrders : completedOrders;

  return (
    <div className="min-h-screen bg-background pb-6">
      {/* Header */}
      <header className="sticky top-0 z-50 glass border-b border-border">
        <div className="container flex items-center justify-between h-16">
          <div className="flex items-center gap-4">
            <Link
              to="/menu"
              className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
            >
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <div>
              <h1 className="font-bold text-foreground">Mes commandes</h1>
              <p className="text-xs text-muted-foreground">
                {orders.length} commande{orders.length > 1 ? 's' : ''}
              </p>
            </div>
          </div>

          <button
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="p-2.5 rounded-xl bg-muted hover:bg-muted/80 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={cn('h-5 w-5', isRefreshing && 'animate-spin')} />
          </button>
          <ThemeToggle />
        </div>
      </header>

      {/* Tabs */}
      <div className="border-b border-border bg-card sticky top-16 z-40">
        <div className="container flex gap-1">
          <button
            onClick={() => setActiveTab('active')}
            className={cn(
              'px-6 py-3 text-sm font-medium border-b-2 transition-colors',
              activeTab === 'active'
                ? 'border-primary text-primary'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            )}
          >
            En cours ({activeOrders.length})
          </button>
          <button
            onClick={() => setActiveTab('completed')}
            className={cn(
              'px-6 py-3 text-sm font-medium border-b-2 transition-colors',
              activeTab === 'completed'
                ? 'border-primary text-primary'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            )}
          >
            Terminées ({completedOrders.length})
          </button>
        </div>
      </div>

      <main className="container py-6">
        {isLoading ? (
          <div className="text-center py-16">
            <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary mb-4" />
            <p className="text-muted-foreground">Chargement de vos commandes...</p>
          </div>
        ) : displayedOrders.length === 0 ? (
          <div className="text-center py-16">
            <Package className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
            <h2 className="text-xl font-bold text-foreground mb-2">
              {activeTab === 'active' ? 'Aucune commande en cours' : 'Aucune commande terminée'}
            </h2>
            <p className="text-muted-foreground mb-6">
              {activeTab === 'active'
                ? 'Commandez vos plats préférés dès maintenant'
                : 'Vos commandes terminées apparaîtront ici'}
            </p>
            {activeTab === 'active' && (
              <Link
                to="/menu"
                className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-primary-foreground rounded-xl font-semibold hover:bg-primary/90 transition-colors"
              >
                Voir le menu
                <ArrowLeft className="h-4 w-4 rotate-180" />
              </Link>
            )}
          </div>
        ) : (
          <div className="space-y-4 max-w-3xl mx-auto">
            {displayedOrders.map((order) => (
              <div key={order._id} className="space-y-4">
                <OrderCard order={order} isClientView />
                {order.status === 'delivering' && <ClientOrderTracking order={order} />}
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

export default MyOrders;
