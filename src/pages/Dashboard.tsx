import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  LayoutDashboard,
  UtensilsCrossed,
  ShoppingBag,
  Users,
  TrendingUp,
  Clock,
  DollarSign,
  ArrowLeft,
  RefreshCw,
  MapPin,
  Trophy,
  Truck,
  Monitor,
} from 'lucide-react';
import { OrderCard } from '@/components/OrderCard';
import { AssignDriverDialog } from '@/components/AssignDriverDialog';
import { MenuManagement } from '@/components/MenuManagement';
import { ZonesManagement } from '@/components/ZonesManagement';
import { UsersManagement } from '@/components/UsersManagement';
import { LeaderboardView } from '@/components/LeaderboardView';
import DriverManagement from '@/components/DriverManagement';
import { Order, OrderStatus, DashboardStats, OrderStatusUpdate, DeliveryDriver } from '@/types';
import { cn } from '@/lib/utils';
import { normalizeOrder, normalizeOrders } from '@/lib/orders';
import { playNotificationSound } from '@/lib/notification-sound';
import { toast } from '@/hooks/use-toast';
import { adminService, ordersService, deliveryService } from '@/api';
import { subscribeToNewOrders, subscribeToOrderUpdates, unsubscribeFromNewOrders, unsubscribeFromOrderUpdates, initSocket, joinRestaurantRoom } from '@/socket/socket';
import { useAuthStore } from '@/stores/authStore';
import { ThemeToggle } from '@/components/ThemeToggle';

type TabType = 'overview' | 'orders' | 'menu' | 'zones' | 'users' | 'leaderboard' | 'drivers';
type OrderFilterType = 'all' | 'pending' | 'ready' | 'delivering' | 'completed';

const Dashboard = () => {
  const { token, user } = useAuthStore();
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [orderFilter, setOrderFilter] = useState<OrderFilterType>('all');
  const [orders, setOrders] = useState<Order[]>([]);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [assignFor, setAssignFor] = useState<Order | null>(null);
  const [drivers, setDrivers] = useState<DeliveryDriver[]>([]);

  // Fetch dashboard stats
  const fetchStats = async () => {
    try {
      const response = await adminService.getDashboardStats();
      setStats(response.data);
    } catch (error) {
      console.error('Error fetching stats:', error);
      toast({
        title: 'Erreur',
        description: 'Impossible de charger les statistiques',
        variant: 'destructive',
      });
    }
  };

  // Fetch orders
  const fetchOrders = async () => {
    try {
      const response = await ordersService.getOrders();
      setOrders(normalizeOrders(response.data.orders || []));
    } catch (error) {
      console.error('Error fetching orders:', error);
      toast({
        title: 'Erreur',
        description: 'Impossible de charger les commandes',
        variant: 'destructive',
      });
    }
  };

  const fetchDrivers = async () => {
    try {
      const response = await deliveryService.getDeliveryDrivers();
      setDrivers(response.data.data?.deliveryDrivers || []);
    } catch (error) {
      console.error('Error fetching drivers:', error);
    }
  };

  // Initial data load
  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      await Promise.all([fetchStats(), fetchOrders(), fetchDrivers()]);
      setIsLoading(false);
    };

    loadData();
  }, []);

  // Setup WebSocket for real-time orders
  useEffect(() => {
    console.log('🔍 Dashboard WebSocket useEffect triggered');
    console.log('🔍 Token:', token ? 'EXISTS' : 'MISSING');
    console.log('🔍 User:', user);
    console.log('🔍 User ID:', user?.id || user?._id);
    
    if (!token) {
      console.warn('⚠️ No token, skipping WebSocket initialization');
      return;
    }

    const ownerId = user?.id || user?._id;
    if (!ownerId) {
      console.warn('⚠️ No user ID (owner), skipping WebSocket initialization');
      return;
    }

    console.log('🔌 Initializing WebSocket for restaurant owner...');
    const socket = initSocket(token);
    
    // Attendre que le socket soit connecté avant de rejoindre la room
    const onConnect = async () => {
      console.log('✅ Socket connected, joining restaurant owner room...');
      await joinRestaurantRoom();
    };

    // Si déjà connecté, rejoindre immédiatement
    if (socket.connected) {
      console.log('✅ Socket already connected, joining restaurant owner room...');
      joinRestaurantRoom();
    } else {
      console.log('⏳ Waiting for socket connection...');
      socket.on('connect', onConnect);
    }

    const handleNewOrder = (order: Order) => {
      console.log('🔔 NEW ORDER RECEIVED:', order);
      
      // Jouer le son de notification
      playNotificationSound();
      
      // Optimistically prepend the new order so UI updates immediately
      setOrders((prev) => [normalizeOrder(order), ...prev]);
      toast({
        title: '🔔 Nouvelle commande !',
        description: `Commande ${order.orderNumber} de ${order.customer?.name || 'Client'}`,
      });
      // Refresh stats
      fetchStats();
      // Ensure orders list is consistent with server (in case of shape differences)
      // We don't await here to avoid blocking the UI thread
      fetchOrders();
    };

    const handleOrderUpdate = (data: OrderStatusUpdate) => {
      console.log('🔄 ORDER UPDATE RECEIVED:', data);
      setOrders((prev) =>
        prev.map((o) => {
          if (o._id === data.orderId) {
            return { ...o, status: data.status as OrderStatus };
          }
          return o;
        })
      );
    };

    subscribeToNewOrders(handleNewOrder);
    subscribeToOrderUpdates(handleOrderUpdate);
    console.log('📡 Subscribed to newOrder and orderStatusUpdate events');

    return () => {
      console.log('🔌 Cleaning up WebSocket subscriptions');
      socket.off('connect', onConnect);
      unsubscribeFromNewOrders(handleNewOrder);
      unsubscribeFromOrderUpdates(handleOrderUpdate);
    };
  }, [token, user]);

  const handleStatusChange = async (orderId: string, newStatus: OrderStatus) => {
    try {
      await ordersService.updateOrderStatus(orderId, { status: newStatus });
      
      setOrders((prev) =>
        prev.map((order) =>
          order._id === orderId ? { ...order, status: newStatus } : order
        )
      );
      
      const statusLabels: Record<OrderStatus, string> = {
        pending: 'en attente',
        ready: 'prête',
        delivering: 'en livraison',
        delivered: 'livrée',
        cancelled: 'annulée',
      };
      
      toast({
        title: 'Statut mis à jour',
        description: `Commande ${statusLabels[newStatus]}`,
      });
    } catch (error) {
      const errorMessage = error instanceof Error && 'response' in error 
        ? (error as { response?: { data?: { message?: string } } }).response?.data?.message 
        : 'Impossible de mettre à jour la commande';
      
      toast({
        title: 'Erreur',
        description: errorMessage,
        variant: 'destructive',
      });
    }
  };

  const handleMarkReady = async (orderId: string) => {
    try {
      const response = await ordersService.markAsReady(orderId);
      const updatedOrder = normalizeOrder(response.data.order);
      
      setOrders((prev) =>
        prev.map((order) =>
          order._id === orderId ? updatedOrder : order
        )
      );
      
      toast({
        title: 'Commande prête !',
        description: 'Les livreurs ont été notifiés',
      });
    } catch (error) {
      const msg = (error as { response?: { data?: { message?: string } } })?.response?.data?.message
        || "Impossible de marquer la commande comme prête";
      toast({ title: 'Erreur', description: msg, variant: 'destructive' });
    }
  };

  const handleAssignDriverRequest = (orderId: string) => {
    const order = orders.find((o) => o._id === orderId);
    if (order) {
      setAssignFor(order);
    }
  };

  const handleAssignDriver = async (driver: DeliveryDriver) => {
    if (!assignFor) return;

    try {
      // Utiliser le nouveau flux pour les commandes en attente
      const response = await ordersService.assignDriverAndStartDelivery(assignFor._id, driver._id);
      const updatedOrder = normalizeOrder(response.data?.order);

      setOrders((prev) =>
        prev.map((o) => (o._id === assignFor._id ? updatedOrder : o))
      );

      toast({
        title: 'Livreur assigné et livraison commencée !',
        description: `${driver.name} prend la commande #${assignFor.orderNumber}`,
      });
      setAssignFor(null);
    } catch (error) {
      const msg = (error as { response?: { data?: { message?: string } } })?.response?.data?.message
        || "Impossible d'attribuer le livreur";
      toast({ title: 'Erreur', description: msg, variant: 'destructive' });
    }
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await Promise.all([fetchStats(), fetchOrders(), fetchDrivers()]);
    setIsRefreshing(false);
    toast({ title: 'Données actualisées' });
  };

  const pendingOrders = orders.filter((o) => o.status === 'pending');
  const readyOrders = orders.filter((o) => o.status === 'ready');
  const deliveringOrders = orders.filter((o) => o.status === 'delivering');
  const completedOrders = orders.filter((o) => ['delivered', 'cancelled'].includes(o.status));

  // Filtered orders based on selected filter
  const getFilteredOrders = () => {
    switch (orderFilter) {
      case 'pending': return pendingOrders;
      case 'ready': return readyOrders;
      case 'delivering': return deliveringOrders;
      case 'completed': return completedOrders;
      case 'all':
      default:
        return [...pendingOrders, ...readyOrders, ...deliveringOrders];
    }
  };

  const filteredOrders = getFilteredOrders();

  const orderFilterButtons = [
    { id: 'all' as const, label: 'Toutes', count: pendingOrders.length + readyOrders.length + deliveringOrders.length, emoji: '📦' },
    { id: 'pending' as const, label: 'En attente', count: pendingOrders.length, emoji: '⏳' },
    { id: 'ready' as const, label: 'Prêtes', count: readyOrders.length, emoji: '✅' },
    { id: 'delivering' as const, label: 'En livraison', count: deliveringOrders.length, emoji: '🛵' },
    { id: 'completed' as const, label: 'Terminées', count: completedOrders.length, emoji: '✨' },
  ];

  const statCards = stats ? [
    { label: 'Commandes aujourd\'hui', value: stats.todayOrdersCount, icon: ShoppingBag, color: 'text-primary' },
    { label: 'Revenu du jour', value: `${(stats.todayRevenue / 1000).toFixed(0)}k FCFA`, icon: DollarSign, color: 'text-success' },
    { label: 'En attente', value: stats.pendingOrders, icon: Clock, color: 'text-warning' },
    { label: 'Clients', value: stats.totalUsers, icon: Users, color: 'text-secondary' },
  ] : [];

  const tabs = [
    { id: 'overview' as const, label: 'Vue d\'ensemble', icon: LayoutDashboard },
    { id: 'orders' as const, label: 'Commandes', icon: ShoppingBag, badge: pendingOrders.length + deliveringOrders.length },
    { id: 'menu' as const, label: 'Menu', icon: UtensilsCrossed },
    { id: 'zones' as const, label: 'Zones', icon: MapPin },
    { id: 'users' as const, label: 'Utilisateurs', icon: Users },
    { id: 'drivers' as const, label: 'Livreurs', icon: Truck },
    { id: 'leaderboard' as const, label: 'Fidélité', icon: Trophy },
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 glass border-b border-border">
        <div className="container flex items-center justify-between h-16">
          <div className="flex items-center gap-4">
            <Link
              to="/"
              className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
            >
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <div>
              <h1 className="font-bold text-foreground">Dashboard</h1>
              <p className="text-xs text-muted-foreground">Restaurant Admin</p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <Link
              to="/wall"
              className="hidden sm:inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 transition-colors text-sm font-semibold"
              title="Vue mur des commandes (écran mural)"
            >
              <Monitor className="h-4 w-4" />
              Mode mural
            </Link>
            <Link
              to="/wall"
              className="sm:hidden p-2.5 rounded-xl bg-primary text-primary-foreground"
              aria-label="Mode mural"
            >
              <Monitor className="h-5 w-5" />
            </Link>
            <button
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="p-2.5 rounded-xl bg-muted hover:bg-muted/80 transition-colors"
            >
              <RefreshCw className={cn("h-5 w-5", isRefreshing && "animate-spin")} />
            </button>
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* Tabs */}
      <div className="border-b border-border bg-card">
        <div className="container flex gap-1 overflow-x-auto scrollbar-hide">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "flex items-center gap-2 px-4 py-3 text-sm font-medium whitespace-nowrap border-b-2 transition-colors",
                activeTab === tab.id
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              )}
            >
              <tab.icon className="h-4 w-4" />
              {tab.label}
              {tab.badge !== undefined && tab.badge > 0 && (
                <span className="px-1.5 py-0.5 bg-primary text-primary-foreground text-xs font-bold rounded-full">
                  {tab.badge}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      <main className="container py-6">
        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <div className="space-y-6 animate-fade-in">
            {/* Stats Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {statCards.map((stat, index) => (
                <div key={index} className="card-elevated p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-muted-foreground">{stat.label}</span>
                    <stat.icon className={cn("h-5 w-5", stat.color)} />
                  </div>
                  <p className="text-2xl font-bold text-foreground">{stat.value}</p>
                </div>
              ))}
            </div>

            {/* Revenue chart placeholder */}
            <div className="card-elevated p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-bold text-lg">Revenus du mois</h2>
                <div className="flex items-center gap-2 text-success">
                  <TrendingUp className="h-4 w-4" />
                  <span className="text-sm font-medium">+12%</span>
                </div>
              </div>
              <div className="h-48 bg-muted/50 rounded-xl flex items-center justify-center">
                <p className="text-muted-foreground">Graphique des revenus</p>
              </div>
              <div className="mt-4 text-center">
                <p className="text-3xl font-bold text-foreground">
                  {stats ? (stats.monthRevenue / 1000).toFixed(0) : '0'}k FCFA
                </p>
                <p className="text-sm text-muted-foreground">
                  {stats?.monthOrdersCount || 0} commandes ce mois
                </p>
              </div>
            </div>

            {/* Recent pending orders */}
            {pendingOrders.length > 0 && (
              <div>
                <h2 className="font-bold text-lg mb-4 flex items-center gap-2">
                  <Clock className="h-5 w-5 text-warning" />
                  Commandes en attente ({pendingOrders.length})
                </h2>
                <div className="space-y-4">
                  {pendingOrders.map((order) => (
                    <OrderCard
                      key={order._id}
                      order={order}
                      showActions
                      onMarkReady={handleMarkReady}
                      onAssignDriver={handleAssignDriverRequest}
                    />
                  ))}
                  {readyOrders.length > 0 && (
                    <div className="mt-6">
                      <h2 className="font-bold text-lg mb-4 flex items-center gap-2">
                        ✅ Commandes prêtes ({readyOrders.length})
                      </h2>
                      <div className="space-y-4">
                        {readyOrders.map((order) => (
                          <OrderCard
                            key={order._id}
                            order={order}
                            showActions
                            onAssignDriver={handleAssignDriverRequest}
                          />
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Orders Tab */}
        {activeTab === 'orders' && (
          <div className="space-y-6 animate-fade-in">
            {/* Order Filters */}
            <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-2">
              {orderFilterButtons.map((filter) => (
                <button
                  key={filter.id}
                  onClick={() => setOrderFilter(filter.id)}
                  className={cn(
                    "flex items-center gap-2 px-4 py-2 rounded-xl font-medium whitespace-nowrap transition-all",
                    orderFilter === filter.id
                      ? "bg-primary text-primary-foreground shadow-md"
                      : "bg-muted text-muted-foreground hover:bg-muted/80"
                  )}
                >
                  <span>{filter.emoji}</span>
                  <span>{filter.label}</span>
                  {filter.count > 0 && (
                    <span className={cn(
                      "px-2 py-0.5 rounded-full text-xs font-bold",
                      orderFilter === filter.id
                        ? "bg-primary-foreground/20 text-primary-foreground"
                        : "bg-background text-foreground"
                    )}>
                      {filter.count}
                    </span>
                  )}
                </button>
              ))}
            </div>

            {/* Filtered Orders */}
            {filteredOrders.length > 0 ? (
              <div className="space-y-4">
                {filteredOrders.map((order) => (
                  <OrderCard
                    key={order._id}
                    order={order}
                    showActions={order.status !== 'delivered' && order.status !== 'cancelled'}
                    onStatusChange={handleStatusChange}
                    onMarkReady={order.status === 'pending' ? handleMarkReady : undefined}
                    onAssignDriver={['pending', 'ready'].includes(order.status) ? handleAssignDriverRequest : undefined}
                  />
                ))}
              </div>
            ) : (
              <div className="text-center py-16">
                <div className="text-5xl mb-4">📭</div>
                <p className="text-muted-foreground">
                  {orderFilter === 'all' ? 'Aucune commande pour le moment' : `Aucune commande ${orderFilterButtons.find(f => f.id === orderFilter)?.label.toLowerCase()}`}
                </p>
              </div>
            )}
          </div>
        )}

        {/* Menu Tab */}
        {activeTab === 'menu' && (
          <div className="animate-fade-in">
            <MenuManagement />
          </div>
        )}

        {/* Zones Tab */}
        {activeTab === 'zones' && (
          <div className="animate-fade-in">
            <ZonesManagement />
          </div>
        )}

        {/* Users Tab */}
        {activeTab === 'users' && (
          <div className="animate-fade-in">
            <UsersManagement />
          </div>
        )}

        {/* Drivers Tab */}
        {activeTab === 'drivers' && (
          <div className="animate-fade-in">
            <DriverManagement />
          </div>
        )}

        {/* Leaderboard Tab */}
        {activeTab === 'leaderboard' && (
          <div className="animate-fade-in">
            <LeaderboardView />
          </div>
        )}
      </main>

      <AssignDriverDialog
        order={assignFor}
        drivers={drivers}
        open={!!assignFor}
        onOpenChange={(open) => !open && setAssignFor(null)}
        onAssign={handleAssignDriver}
      />
    </div>
  );
};

export default Dashboard;
