import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, MapPin, Phone, Package, Loader2, Navigation, CheckCircle } from 'lucide-react';
import { AvailableOrder, DriverLocationUpdate } from '@/types';
import { deliveryService } from '@/api';
import { toast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { generateGoogleMapsUrl } from '@/lib/geolocation';
import { ThemeToggle } from '@/components/ThemeToggle';

const DeliveryDetails = () => {
  const { orderId } = useParams<{ orderId: string }>();
  const navigate = useNavigate();
  const [order, setOrder] = useState<AvailableOrder | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isStarting, setIsStarting] = useState(false);
  const [isCompleting, setIsCompleting] = useState(false);
  const [currentLocation, setCurrentLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const locationIntervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const fetchOrderDetails = async () => {
      if (!orderId) return;

      try {
        const response = await deliveryService.getMyDeliveries();
        const foundOrder = response.data.data.orders.find((o) => o._id === orderId);
        
        if (foundOrder) {
          setOrder(foundOrder);
        } else {
          toast({
            title: 'Commande introuvable',
            description: 'Cette commande n\'existe pas ou ne vous est pas assignée',
            variant: 'destructive',
          });
          navigate('/delivery-dashboard');
        }
      } catch (error) {
        console.error('Error fetching order:', error);
        toast({
          title: 'Erreur',
          description: 'Impossible de charger les détails de la commande',
          variant: 'destructive',
        });
      } finally {
        setIsLoading(false);
      }
    };

    fetchOrderDetails();
  }, [orderId, navigate]);

  // GPS tracking (toutes les 5 minutes si status = delivering)
  useEffect(() => {
    if (!order || order.status !== 'delivering' || !orderId) return;

    const sendLocation = async (position: GeolocationPosition) => {
      const { latitude, longitude } = position.coords;
      setCurrentLocation({ latitude, longitude });

      try {
        await deliveryService.updateDriverLocation({
          orderId,
          latitude,
          longitude,
        });
        console.log('📍 Position GPS envoyée');
      } catch (error) {
        console.error('Erreur envoi GPS:', error);
      }
    };

    // Envoyer position immédiatement
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(sendLocation, (error) => {
        console.error('Erreur GPS:', error);
        toast({
          title: 'Localisation désactivée',
          description: 'Activez la géolocalisation pour suivre la livraison',
          variant: 'destructive',
        });
      });

      // Puis toutes les 5 minutes
      locationIntervalRef.current = setInterval(() => {
        navigator.geolocation.getCurrentPosition(sendLocation);
      }, 5 * 60 * 1000); // 5 minutes
    }

    return () => {
      if (locationIntervalRef.current) {
        clearInterval(locationIntervalRef.current);
      }
    };
  }, [order, orderId]);

  const handleStartDelivery = async () => {
    if (!orderId) return;

    setIsStarting(true);
    try {
      await deliveryService.startDelivery(orderId);
      setOrder((prev) => prev ? { ...prev, status: 'delivering' } : null);
      toast({
        title: '🚚 Livraison démarrée',
        description: 'Le client a été notifié. Bonne route !',
      });
    } catch (error) {
      const message = error instanceof Error && 'response' in error
        ? (error as { response?: { data?: { message?: string } } }).response?.data?.message
        : 'Impossible de démarrer la livraison';
      toast({
        title: 'Erreur',
        description: message,
        variant: 'destructive',
      });
    } finally {
      setIsStarting(false);
    }
  };

  const handleCompleteDelivery = async () => {
    if (!orderId) return;

    setIsCompleting(true);
    try {
      await deliveryService.completeDelivery(orderId);
      toast({
        title: '✅ Livraison terminée !',
        description: 'Le client a été notifié. Bon travail !',
      });
      navigate('/delivery-dashboard');
    } catch (error) {
      const message = error instanceof Error && 'response' in error
        ? (error as { response?: { data?: { message?: string } } }).response?.data?.message
        : 'Impossible de terminer la livraison';
      toast({
        title: 'Erreur',
        description: message,
        variant: 'destructive',
      });
    } finally {
      setIsCompleting(false);
    }
  };

  const openGoogleMaps = () => {
    if (!order?.deliveryAddress.gpsCoordinates) {
      toast({
        title: 'Coordonnées GPS manquantes',
        description: 'Impossible d\'ouvrir l\'itinéraire sans coordonnées GPS',
        variant: 'destructive',
      });
      return;
    }
    const { latitude, longitude } = order.deliveryAddress.gpsCoordinates;
    const url = generateGoogleMapsUrl(latitude, longitude);
    window.open(url, '_blank');
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('fr-FR').format(amount);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!order) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background pb-6">
      {/* Header */}
      <header className="sticky top-0 z-50 glass border-b border-border">
        <div className="container flex items-center justify-between h-16">
          <div className="flex items-center gap-4">
            <Link
              to="/delivery-dashboard"
              className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
            >
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <div>
              <h1 className="font-bold text-foreground">{order.orderNumber}</h1>
              <p className="text-xs text-muted-foreground">
                {order.status === 'ready' ? 'Prête à livrer' : order.status === 'delivering' ? 'En livraison' : 'Livrée'}
              </p>
            </div>
          </div>
          <ThemeToggle />
        </div>
      </header>

      <main className="container py-6 max-w-2xl mx-auto space-y-6">
        {/* Status */}
        <div className={cn(
          'p-4 rounded-xl border-2',
          order.status === 'ready' && 'bg-warning/10 border-warning/20',
          order.status === 'delivering' && 'bg-accent/10 border-accent/20',
          order.status === 'delivered' && 'bg-success/10 border-success/20'
        )}>
          <p className="text-center font-semibold">
            {order.status === 'ready' && '📦 Commande prête à livrer'}
            {order.status === 'delivering' && '🚚 Livraison en cours'}
            {order.status === 'delivered' && '✅ Livraison terminée'}
          </p>
        </div>

        {/* Client */}
        <div className="bg-card border border-border rounded-xl p-4 space-y-3">
          <h2 className="font-bold text-foreground">👤 Client</h2>
          <div className="space-y-2">
            <p className="text-foreground">{order.customer.name}</p>
            <a 
              href={`tel:${order.customer.phone}`}
              className="flex items-center gap-2 text-primary hover:underline"
            >
              <Phone className="h-4 w-4" />
              {order.customer.phone}
            </a>
          </div>
        </div>

        {/* Adresse de livraison */}
        <div className="bg-card border border-border rounded-xl p-4 space-y-3">
          <h2 className="font-bold text-foreground">📍 Adresse de livraison</h2>
          <div className="space-y-2">
            <div className="flex items-start gap-2">
              <MapPin className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
              <div className="text-sm flex-1">
                <p className="text-foreground font-medium">{order.deliveryAddress.landmark}</p>
                {order.deliveryAddress.zone && (
                  <p className="text-muted-foreground">{order.deliveryAddress.zone}</p>
                )}
                {order.deliveryAddress.gpsCoordinates && (
                  <p className="text-muted-foreground text-xs mt-1">
                    📍 GPS: {order.deliveryAddress.gpsCoordinates.latitude.toFixed(5)}, {order.deliveryAddress.gpsCoordinates.longitude.toFixed(5)}
                  </p>
                )}
              </div>
            </div>

            {order.deliveryAddress.gpsCoordinates && (
              <button
                onClick={openGoogleMaps}
                className="w-full py-2.5 px-4 bg-primary hover:bg-primary/90 text-primary-foreground rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
              >
                <Navigation className="h-4 w-4" />
                Ouvrir l'itinéraire dans Google Maps
              </button>
            )}

            {!order.deliveryAddress.gpsCoordinates && (
              <div className="w-full py-2 px-4 bg-muted/50 rounded-lg text-center">
                <p className="text-xs text-muted-foreground">
                  📍 Coordonnées GPS non disponibles
                </p>
              </div>
            )}

            {order.distance && (
              <p className="text-sm text-muted-foreground">
                Distance : {order.distance.toFixed(1)} km
                {order.estimatedDeliveryTime && ` · ~${order.estimatedDeliveryTime} min`}
              </p>
            )}
          </div>
        </div>

        {/* Articles commandés */}
        <div className="bg-card border border-border rounded-xl p-4 space-y-3">
          <h2 className="font-bold text-foreground">📦 Articles commandés</h2>
          <div className="space-y-2">
            {order.items.map((item, index) => (
              <div key={index} className="flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary/10 text-primary text-xs font-bold">
                    {item.quantity}
                  </span>
                  <span className="text-sm text-foreground">{item.menuItem.name}</span>
                </div>
                <span className="text-sm text-muted-foreground">
                  {formatCurrency(item.price * item.quantity)} FCFA
                </span>
              </div>
            ))}
          </div>

          <div className="pt-3 border-t border-border space-y-1">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Sous-total</span>
              <span className="text-foreground">{formatCurrency(order.subtotal)} FCFA</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Livraison</span>
              <span className="text-foreground">{formatCurrency(order.deliveryFee || 0)} FCFA</span>
            </div>
            <div className="flex justify-between text-base font-bold pt-2">
              <span className="text-foreground">Total</span>
              <span className="text-primary">{formatCurrency(order.totalAmount)} FCFA</span>
            </div>
          </div>
        </div>

        {/* Position actuelle (si en livraison) */}
        {order.status === 'delivering' && currentLocation && (
          <div className="bg-card border border-border rounded-xl p-4 space-y-2">
            <h2 className="font-bold text-foreground">📍 Ma position actuelle</h2>
            <p className="text-sm text-muted-foreground">
              Latitude : {currentLocation.latitude.toFixed(6)}
            </p>
            <p className="text-sm text-muted-foreground">
              Longitude : {currentLocation.longitude.toFixed(6)}
            </p>
            <p className="text-xs text-muted-foreground mt-2">
              ℹ️ Position envoyée toutes les 5 minutes
            </p>
          </div>
        )}

        {/* Actions */}
        <div className="space-y-3">
          {order.status === 'ready' && (
            <button
              onClick={handleStartDelivery}
              disabled={isStarting}
              className="w-full py-3 bg-primary text-primary-foreground rounded-xl font-bold hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {isStarting ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Démarrage...
                </>
              ) : (
                <>
                  <Navigation className="h-5 w-5" />
                  🚚 Commencer la livraison
                </>
              )}
            </button>
          )}

          {order.status === 'delivering' && (
            <button
              onClick={handleCompleteDelivery}
              disabled={isCompleting}
              className="w-full py-3 bg-success text-success-foreground rounded-xl font-bold hover:bg-success/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {isCompleting ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Finalisation...
                </>
              ) : (
                <>
                  <CheckCircle className="h-5 w-5" />
                  ✅ Livraison effectuée
                </>
              )}
            </button>
          )}
        </div>
      </main>
    </div>
  );
};

export default DeliveryDetails;
