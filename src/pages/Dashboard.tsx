import { useState } from 'react';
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
} from 'lucide-react';
import { OrderCard } from '@/components/OrderCard';
import { Order, OrderStatus, DashboardStats } from '@/types';
import { cn } from '@/lib/utils';
import { toast } from '@/hooks/use-toast';

// Mock data
const mockStats: DashboardStats = {
  totalUsers: 156,
  totalOrders: 423,
  totalMenuItems: 24,
  pendingOrders: 3,
  todayRevenue: 45000,
  todayOrdersCount: 12,
  monthRevenue: 850000,
  monthOrdersCount: 215,
  topItems: [],
};

const mockOrders: Order[] = [
  {
    _id: '1',
    orderNumber: 'ORD-20260129-001',
    status: 'pending',
    items: [
      { menuItem: { _id: '1', name: 'Riz sauce arachide', description: '', price: 1500, category: 'Plats', isAvailable: true }, quantity: 2, price: 1500 },
      { menuItem: { _id: '2', name: 'Poulet braisé', description: '', price: 3500, category: 'Grillades', isAvailable: true }, quantity: 1, price: 3500 },
    ],
    subtotal: 6500,
    deliveryFee: 500,
    totalAmount: 7000,
    customer: { id: '1', name: 'Kofi Mensah', phone: '+22890123456', role: 'client', loyaltyPoints: 50 },
    deliveryAddress: { _id: '1', landmark: 'Face à la pharmacie', zone: 'Hédzranawoé', gpsCoordinates: { latitude: 6.1319, longitude: 1.2228 } },
    paymentMethod: 'cash',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    _id: '2',
    orderNumber: 'ORD-20260129-002',
    status: 'preparing',
    items: [
      { menuItem: { _id: '3', name: 'Fufu + sauce graine', description: '', price: 2500, category: 'Plats', isAvailable: true }, quantity: 2, price: 2500 },
    ],
    subtotal: 5000,
    deliveryFee: 500,
    totalAmount: 5500,
    customer: { id: '2', name: 'Ama Lawson', phone: '+22891234567', role: 'client', loyaltyPoints: 120 },
    deliveryAddress: { _id: '2', landmark: 'À côté du marché', zone: 'Bè', gpsCoordinates: { latitude: 6.1319, longitude: 1.2228 } },
    paymentMethod: 'mobile_money',
    createdAt: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    _id: '3',
    orderNumber: 'ORD-20260129-003',
    status: 'delivering',
    items: [
      { menuItem: { _id: '4', name: 'Poisson braisé', description: '', price: 4500, category: 'Grillades', isAvailable: true }, quantity: 1, price: 4500 },
      { menuItem: { _id: '5', name: 'Jus de bissap', description: '', price: 500, category: 'Boissons', isAvailable: true }, quantity: 2, price: 500 },
    ],
    subtotal: 5500,
    deliveryFee: 500,
    totalAmount: 6000,
    customer: { id: '3', name: 'Yao Kokou', phone: '+22892345678', role: 'client', loyaltyPoints: 80 },
    deliveryAddress: { _id: '3', landmark: 'Immeuble blanc 3 étages', zone: 'Tokoin', gpsCoordinates: { latitude: 6.1319, longitude: 1.2228 } },
    paymentMethod: 'cash',
    createdAt: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

type TabType = 'overview' | 'orders' | 'menu';

const statCards = [
  { label: 'Commandes aujourd\'hui', value: mockStats.todayOrdersCount, icon: ShoppingBag, color: 'text-primary' },
  { label: 'Revenu du jour', value: `${(mockStats.todayRevenue / 1000).toFixed(0)}k FCFA`, icon: DollarSign, color: 'text-success' },
  { label: 'En attente', value: mockStats.pendingOrders, icon: Clock, color: 'text-warning' },
  { label: 'Clients', value: mockStats.totalUsers, icon: Users, color: 'text-secondary' },
];

const Dashboard = () => {
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [orders, setOrders] = useState<Order[]>(mockOrders);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleStatusChange = (orderId: string, newStatus: OrderStatus) => {
    setOrders((prev) =>
      prev.map((order) =>
        order._id === orderId ? { ...order, status: newStatus } : order
      )
    );
    
    const statusLabels: Record<OrderStatus, string> = {
      pending: 'en attente',
      confirmed: 'confirmée',
      preparing: 'en préparation',
      delivering: 'en livraison',
      delivered: 'livrée',
      cancelled: 'annulée',
    };
    
    toast({
      title: 'Statut mis à jour',
      description: `Commande ${statusLabels[newStatus]}`,
    });
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await new Promise((resolve) => setTimeout(resolve, 1000));
    setIsRefreshing(false);
    toast({ title: 'Données actualisées' });
  };

  const pendingOrders = orders.filter((o) => o.status === 'pending');
  const activeOrders = orders.filter((o) => ['confirmed', 'preparing', 'delivering'].includes(o.status));
  const completedOrders = orders.filter((o) => ['delivered', 'cancelled'].includes(o.status));

  const tabs = [
    { id: 'overview' as const, label: 'Vue d\'ensemble', icon: LayoutDashboard },
    { id: 'orders' as const, label: 'Commandes', icon: ShoppingBag, badge: pendingOrders.length },
    { id: 'menu' as const, label: 'Menu', icon: UtensilsCrossed },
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
          
          <button
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="p-2.5 rounded-xl bg-muted hover:bg-muted/80 transition-colors"
          >
            <RefreshCw className={cn("h-5 w-5", isRefreshing && "animate-spin")} />
          </button>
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
                  {(mockStats.monthRevenue / 1000).toFixed(0)}k FCFA
                </p>
                <p className="text-sm text-muted-foreground">
                  {mockStats.monthOrdersCount} commandes ce mois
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
                      onStatusChange={handleStatusChange}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Orders Tab */}
        {activeTab === 'orders' && (
          <div className="space-y-8 animate-fade-in">
            {/* Pending */}
            {pendingOrders.length > 0 && (
              <section>
                <h2 className="font-bold text-lg mb-4 flex items-center gap-2">
                  ⏳ En attente ({pendingOrders.length})
                </h2>
                <div className="space-y-4">
                  {pendingOrders.map((order) => (
                    <OrderCard
                      key={order._id}
                      order={order}
                      showActions
                      onStatusChange={handleStatusChange}
                    />
                  ))}
                </div>
              </section>
            )}

            {/* Active */}
            {activeOrders.length > 0 && (
              <section>
                <h2 className="font-bold text-lg mb-4 flex items-center gap-2">
                  🔥 En cours ({activeOrders.length})
                </h2>
                <div className="space-y-4">
                  {activeOrders.map((order) => (
                    <OrderCard
                      key={order._id}
                      order={order}
                      showActions
                      onStatusChange={handleStatusChange}
                    />
                  ))}
                </div>
              </section>
            )}

            {/* Completed */}
            {completedOrders.length > 0 && (
              <section>
                <h2 className="font-bold text-lg mb-4 flex items-center gap-2">
                  ✅ Terminées ({completedOrders.length})
                </h2>
                <div className="space-y-4">
                  {completedOrders.map((order) => (
                    <OrderCard key={order._id} order={order} />
                  ))}
                </div>
              </section>
            )}

            {orders.length === 0 && (
              <div className="text-center py-16">
                <div className="text-5xl mb-4">📭</div>
                <p className="text-muted-foreground">Aucune commande pour le moment</p>
              </div>
            )}
          </div>
        )}

        {/* Menu Tab */}
        {activeTab === 'menu' && (
          <div className="animate-fade-in">
            <div className="text-center py-16">
              <div className="text-5xl mb-4">🍽️</div>
              <h2 className="text-xl font-bold text-foreground mb-2">
                Gestion du menu
              </h2>
              <p className="text-muted-foreground mb-6">
                Ajoutez, modifiez ou supprimez des plats
              </p>
              <button className="px-6 py-3 bg-primary text-primary-foreground rounded-xl font-semibold hover:bg-primary/90 transition-colors">
                Ajouter un plat
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default Dashboard;
