import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Package, Loader2, RefreshCw, MapPin, Phone, Clock, DollarSign, Navigation } from 'lucide-react';
import { AvailableOrder, OrderStatus } from '@/types';
import { deliveryService } from '@/api';
import { toast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { playNotificationSound } from '@/lib/notification-sound';
import { generateGoogleMapsUrl } from '@/lib/geolocation';
import { 
  subscribeToNewOrdersReady, 
  subscribeToOrderTaken,
  unsubscribeFromNewOrdersReady, 
  unsubscribeFromOrderTaken,
  initSocket, 
  joinDeliveryDriverRoom 
} from '@/socket/socket';
import { useAuthStore } from '@/stores/authStore';
import { ThemeToggle } from '@/components/ThemeToggle';

const DeliveryDriverDashboard = () => {
  const { token, user } = useAuthStore();
  const [availableOrders, setAvailableOrders] = useState<AvailableOrder[]>([]);
  const [myDeliveries, setMyDeliveries] = useState<AvailableOrder[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<'available' | 'mydeliveries'>('available');
  const [takingOrder, setTakingOrder] = useState<string | null>(null);

  const fetchAvailableOrders = async () => {
    try {
      const response = await deliveryService.getAvailableOrders();
      setAvailableOrders(response.data.data.orders || []);
    } catch (error) {
      console.error('Error fetching available orders:', error);
      toast({
        title: 'Erreur',
        description: 'Impossible de charger les commandes disponibles',
        variant: 'destructive',
      });
    }
  };

  const fetchMyDeliveries = async () => {
    try {
      const response = await deliveryService.getMyDeliveries();
      setMyDeliveries(response.data.data.orders || []);
    } catch (error) {
      console.error('Error fetching my deliveries:', error);
      toast({
        title: 'Erreur',
        description: 'Impossible de charger vos livraisons',
        variant: 'destructive',
      });
    }
  };

  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      await Promise.all([fetchAvailableOrders(), fetchMyDeliveries()]);
      setIsLoading(false);
    };

    loadData();
  }, []);

  // WebSocket pour notifications temps réel
  useEffect(() => {
    const userId = user?._id || user?.id;
    
    console.log('🔍 useEffect WebSocket - token:', token ? '✅ Present' : '❌ Missing');
    console.log('🔍 useEffect WebSocket - user:', user);
    console.log('🔍 useEffect WebSocket - userId:', userId);

    if (!token || !userId) {
      console.warn('⚠️ WebSocket not initialized: missing token or user ID');
      return;
    }

    console.log('🔍 Delivery Driver WebSocket initialization');
    const socket = initSocket(token);

    const onConnect = () => {
      console.log('✅ Socket connected, joining delivery driver room...');
      joinDeliveryDriverRoom(userId);
    };

    if (socket.connected) {
      console.log('✅ Socket already connected');
      joinDeliveryDriverRoom(userId);
    } else {
      socket.on('connect', onConnect);
    }

    const handleNewOrderReady = (order: Partial<AvailableOrder> & { orderId?: string; clientName?: string; clientPhone?: string }) => {
      console.log('📦 NEW ORDER READY (raw):', order);
      
      // Transformer la structure du backend vers AvailableOrder
      const transformedOrder: AvailableOrder = {
        _id: order.orderId || order._id || '',
        orderNumber: order.orderNumber || '',
        customer: {
          name: order.clientName || order.customer?.name || 'Client',
          phone: order.clientPhone || order.customer?.phone || '',
        },
        deliveryAddress: order.deliveryAddress!,
        subtotal: order.subtotal || 0,
        totalAmount: order.totalAmount || 0,
        deliveryFee: order.deliveryFee || 0,
        distance: order.distance,
        estimatedDeliveryTime: order.estimatedDeliveryTime,
        status: 'ready' as OrderStatus,
        items: order.items || [],
        paymentMethod: order.paymentMethod || 'cash',
        createdAt: order.createdAt || new Date().toISOString(),
        updatedAt: order.updatedAt || new Date().toISOString(),
      };
      
      console.log('📦 NEW ORDER READY (transformed):', transformedOrder);
      playNotificationSound();
      setAvailableOrders((prev) => [transformedOrder, ...prev]);
      toast({
        title: '🆕 Nouvelle commande disponible !',
        description: `${transformedOrder.customer.name} - ${transformedOrder.totalAmount} FCFA`,
        duration: 8000,
      });
    };

    const handleOrderTaken = (data: { orderId: string }) => {
      console.log('❌ ORDER TAKEN:', data);
      setAvailableOrders((prev) => prev.filter((o) => o._id !== data.orderId));
    };

    subscribeToNewOrdersReady(handleNewOrderReady);
    subscribeToOrderTaken(handleOrderTaken);

    return () => {
      socket.off('connect', onConnect);
      unsubscribeFromNewOrdersReady(handleNewOrderReady);
      unsubscribeFromOrderTaken(handleOrderTaken);
    };
  }, [token, user]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await Promise.all([fetchAvailableOrders(), fetchMyDeliveries()]);
    setIsRefreshing(false);
  };

  const handleTakeOrder = async (orderId: string) => {
    setTakingOrder(orderId);
    try {
      await deliveryService.takeOrder(orderId);
      
      // Déplacer vers mes livraisons
      const order = availableOrders.find((o) => o._id === orderId);
      if (order) {
        setMyDeliveries((prev) => [order, ...prev]);
      }
      setAvailableOrders((prev) => prev.filter((o) => o._id !== orderId));
      
      toast({
        title: '✅ Commande prise !',
        description: 'Vous pouvez maintenant commencer la livraison',
      });

      // Basculer vers l'onglet "Mes livraisons"
      setActiveTab('mydeliveries');
    } catch (error) {
      const message = error instanceof Error && 'response' in error
        ? (error as { response?: { data?: { message?: string } } }).response?.data?.message
        : 'Impossible de prendre cette commande';
      toast({
        title: 'Erreur',
        description: message,
        variant: 'destructive',
      });
    } finally {
      setTakingOrder(null);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('fr-FR').format(amount);
  };

  const OrderCard = ({ order, showTakeButton }: { order: AvailableOrder; showTakeButton: boolean }) => {
    const hasGPS = order.deliveryAddress?.gpsCoordinates?.latitude && order.deliveryAddress?.gpsCoordinates?.longitude;
    
    const handleOpenMaps = () => {
      if (hasGPS) {
        const url = generateGoogleMapsUrl(
          order.deliveryAddress.gpsCoordinates!.latitude,
          order.deliveryAddress.gpsCoordinates!.longitude
        );
        window.open(url, '_blank');
      }
    };

    return (
      <div className="bg-card border border-border rounded-xl p-4 space-y-3 hover:shadow-lg transition-shadow">
        <div className="flex items-start justify-between">
          <div>
            <p className="font-bold text-lg text-foreground">{order.orderNumber}</p>
            <p className="text-sm text-muted-foreground">{order.customer.name}</p>
          </div>
          <div className="text-right">
            <p className="font-bold text-primary">{formatCurrency(order.totalAmount)} FCFA</p>
            {order.distance && (
              <p className="text-xs text-muted-foreground">{order.distance.toFixed(1)} km</p>
            )}
          </div>
        </div>

        <div className="space-y-2">
          {/* Adresse */}
          <div className="flex items-start gap-2">
            <MapPin className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
            <div className="text-sm flex-1">
              <p className="text-foreground">{order.deliveryAddress.landmark}</p>
              {hasGPS ? (
                <p className="text-muted-foreground text-xs">
                  📍 GPS: {order.deliveryAddress.gpsCoordinates!.latitude.toFixed(5)}, {order.deliveryAddress.gpsCoordinates!.longitude.toFixed(5)}
                </p>
              ) : order.deliveryAddress.zone ? (
                <p className="text-muted-foreground">{order.deliveryAddress.zone}</p>
              ) : (
                <p className="text-muted-foreground text-xs">📍 Coordonnées GPS non disponibles</p>
              )}
            </div>
          </div>

          {/* Bouton Google Maps */}
          {hasGPS && (
          <button
              onClick={handleOpenMaps}
              className="flex items-center gap-2 w-full py-2 px-3 bg-primary hover:bg-primary/90 text-primary-foreground rounded-lg text-sm font-medium transition-colors"
            >
              <Navigation className="h-4 w-4" />
              <span>Ouvrir l'itinéraire dans Google Maps</span>
            </button>
          )}

        {/* Téléphone */}
        <div className="flex items-center gap-2">
          <Phone className="h-4 w-4 text-muted-foreground flex-shrink-0" />
          <a 
            href={`tel:${order.customer.phone}`}
            className="text-sm text-primary hover:underline"
          >
            {order.customer.phone}
          </a>
        </div>

        {/* Temps estimé */}
        {order.estimatedDeliveryTime && (
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-muted-foreground flex-shrink-0" />
            <p className="text-sm text-muted-foreground">
              ~{order.estimatedDeliveryTime} min
            </p>
          </div>
        )}

        {/* Frais de livraison */}
        <div className="flex items-center gap-2">
          <DollarSign className="h-4 w-4 text-muted-foreground flex-shrink-0" />
          <p className="text-sm text-muted-foreground">
            Livraison : {formatCurrency(order.deliveryFee || 0)} FCFA
          </p>
        </div>
      </div>

      {showTakeButton && (
        <button
          onClick={() => handleTakeOrder(order._id)}
          disabled={takingOrder === order._id}
          className="w-full py-2.5 bg-primary text-primary-foreground rounded-lg font-semibold hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {takingOrder === order._id ? (
            <span className="flex items-center justify-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin" />
              Prise en cours...
            </span>
          ) : (
            '✋ Prendre cette commande'
          )}
        </button>
      )}

      {!showTakeButton && (
        <Link
          to={`/delivery/${order._id}`}
          className="block w-full py-2.5 bg-primary text-primary-foreground rounded-lg font-semibold text-center hover:bg-primary/90 transition-colors"
        >
          📦 Voir les détails
        </Link>
      )}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-background pb-6">
      {/* Header */}
      <header className="sticky top-0 z-50 glass border-b border-border">
        <div className="container flex items-center justify-between h-16">
          <div>
            <h1 className="font-bold text-foreground">🚚 Livraisons</h1>
            <p className="text-xs text-muted-foreground">
              {availableOrders.length} disponibles · {myDeliveries.length} en cours
            </p>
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
            onClick={() => setActiveTab('available')}
            className={cn(
              'px-6 py-3 text-sm font-medium border-b-2 transition-colors',
              activeTab === 'available'
                ? 'border-primary text-primary'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            )}
          >
            📋 Disponibles ({availableOrders.length})
          </button>
          <button
            onClick={() => setActiveTab('mydeliveries')}
            className={cn(
              'px-6 py-3 text-sm font-medium border-b-2 transition-colors',
              activeTab === 'mydeliveries'
                ? 'border-primary text-primary'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            )}
          >
            🚚 Mes livraisons ({myDeliveries.length})
          </button>
        </div>
      </div>

      <main className="container py-6">
        {isLoading ? (
          <div className="text-center py-16">
            <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary mb-4" />
            <p className="text-muted-foreground">Chargement...</p>
          </div>
        ) : (
          <>
            {activeTab === 'available' && (
              <div className="space-y-4 max-w-3xl mx-auto">
                {availableOrders.length === 0 ? (
                  <div className="text-center py-16">
                    <Package className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
                    <h2 className="text-xl font-bold text-foreground mb-2">
                      Aucune commande disponible
                    </h2>
                    <p className="text-muted-foreground">
                      Vous serez notifié dès qu'une nouvelle commande arrive
                    </p>
                  </div>
                ) : (
                  availableOrders.map((order) => (
                    <OrderCard key={order._id} order={order} showTakeButton={true} />
                  ))
                )}
              </div>
            )}

            {activeTab === 'mydeliveries' && (
              <div className="space-y-4 max-w-3xl mx-auto">
                {myDeliveries.length === 0 ? (
                  <div className="text-center py-16">
                    <Package className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
                    <h2 className="text-xl font-bold text-foreground mb-2">
                      Aucune livraison en cours
                    </h2>
                    <p className="text-muted-foreground">
                      Prenez une commande depuis l'onglet "Disponibles"
                    </p>
                  </div>
                ) : (
                  myDeliveries.map((order) => (
                    <OrderCard key={order._id} order={order} showTakeButton={false} />
                  ))
                )}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
};

export default DeliveryDriverDashboard;
