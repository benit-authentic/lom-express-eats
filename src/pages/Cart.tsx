import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, MapPin, Loader2, Check, Navigation } from 'lucide-react';
import { useCartStore } from '@/stores/cartStore';
import { useAuthStore } from '@/stores/authStore';
import { CartSummary } from '@/components/CartSummary';
import { toast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { ordersService, zonesService } from '@/api';
import { ThemeToggle } from '@/components/ThemeToggle';

type PaymentMethod = 'cash';
type DeliveryMode = 'gps' | 'manual';

interface Zone {
  _id: string;
  name: string;
  deliveryFee: number;
  isActive: boolean;
}

const Cart = () => {
  const navigate = useNavigate();
  const { items, getSubtotal, clearCart } = useCartStore();
  const { isAuthenticated } = useAuthStore();
  
  // Delivery mode
  const [deliveryMode, setDeliveryMode] = useState<DeliveryMode>('gps');
  const [gpsCoords, setGpsCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const [isGettingLocation, setIsGettingLocation] = useState(false);
  const [distance, setDistance] = useState<number | null>(null);
  const [estimatedTime, setEstimatedTime] = useState<number | null>(null);
  
  // Manual mode
  const [zones, setZones] = useState<Zone[]>([]);
  const [zone, setZone] = useState('');
  const [isLoadingZones, setIsLoadingZones] = useState(true);
  
  // Common fields
  const [deliveryFee, setDeliveryFee] = useState<number | null>(null);
  const [landmark, setLandmark] = useState('');
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [orderNumber, setOrderNumber] = useState<string>('');

  // Step management
  const [hasSelectedDelivery, setHasSelectedDelivery] = useState(false);

  // Fetch zones from API
  useEffect(() => {
    const fetchZones = async () => {
      try {
        const response = await zonesService.getZones();
        setZones(response.data.zones || []);
      } catch (error) {
        console.error('Error fetching zones:', error);
        toast({
          title: 'Erreur',
          description: 'Impossible de charger les zones de livraison',
          variant: 'destructive',
        });
      } finally {
        setIsLoadingZones(false);
      }
    };

    fetchZones();
  }, []);

  // Get user location (GPS mode)
  const getUserLocation = async () => {
    setIsGettingLocation(true);
    
    if (!navigator.geolocation) {
      toast({
        title: 'GPS non disponible',
        description: 'Votre navigateur ne supporte pas la géolocalisation',
        variant: 'destructive',
      });
      setDeliveryMode('manual');
      setIsGettingLocation(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const coords = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        };
        
        setGpsCoords(coords);
        setHasSelectedDelivery(true);
        
        // Calculate delivery fee by distance
        try {
          const response = await zonesService.calculateFeeByDistance(coords);
          setDeliveryFee(response.data.deliveryFee);
          setDistance(response.data.distance);
          setEstimatedTime(response.data.estimatedDeliveryTime);
          
          toast({
            title: 'Position enregistrée',
            description: `Distance: ${response.data.distance.toFixed(1)} km - ${response.data.deliveryFee} FCFA`,
          });
        } catch (error) {
          console.error('Error calculating fee:', error);
          toast({
            title: 'Erreur',
            description: 'Impossible de calculer les frais de livraison',
            variant: 'destructive',
          });
        }
        
        setIsGettingLocation(false);
      },
      (error) => {
        console.error('Geolocation error:', error);
        toast({
          title: 'Erreur GPS',
          description: 'Impossible d\'obtenir votre position. Veuillez choisir manuellement.',
          variant: 'destructive',
        });
        setDeliveryMode('manual');
        setIsGettingLocation(false);
      }
    );
  };

  // Calculate delivery fee when zone changes (manual mode)
  useEffect(() => {
    const fetchDeliveryFee = async () => {
      if (deliveryMode !== 'manual' || !zone) return;
      
      try {
        const response = await zonesService.calculateDeliveryFee(zone);
        setDeliveryFee(response.data.deliveryFee);
        setHasSelectedDelivery(true);
      } catch (error) {
        console.error('Error calculating delivery fee:', error);
      }
    };

    fetchDeliveryFee();
  }, [zone, deliveryMode]);

  const subtotal = getSubtotal();
  const total = deliveryFee !== null ? subtotal + deliveryFee : null;

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('fr-TG').format(price) + ' FCFA';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isAuthenticated) {
      toast({
        title: 'Connexion requise',
        description: 'Veuillez vous connecter pour commander',
        variant: 'destructive',
      });
      navigate('/login');
      return;
    }

    // Validation based on delivery mode
    if (deliveryMode === 'gps') {
      if (!gpsCoords) {
        toast({
          title: 'Position manquante',
          description: 'Veuillez activer la géolocalisation ou choisir le mode manuel',
          variant: 'destructive',
        });
        return;
      }
      if (!landmark) {
        toast({
          title: 'Point de repère manquant',
          description: 'Veuillez préciser un point de repère pour faciliter la livraison',
          variant: 'destructive',
        });
        return;
      }
    } else {
      if (!zone || !landmark) {
        toast({
          title: 'Adresse incomplète',
          description: 'Veuillez renseigner votre zone et point de repère',
          variant: 'destructive',
        });
        return;
      }
    }

    setIsLoading(true);

    try {
      // Prepare order data according to API spec
      const orderData: {
        items: Array<{ menuItem: string; quantity: number }>;
        deliveryAddress: {
          gpsCoordinates?: { latitude: number; longitude: number };
          landmark: string;
          zone?: string;
        };
        paymentMethod: PaymentMethod;
        notes?: string;
      } = {
        items: items.map(item => ({
          menuItem: item.menuItem._id,
          quantity: item.quantity,
        })),
        deliveryAddress: {
          landmark,
        },
        paymentMethod,
        notes: notes || undefined,
      };

      // Add GPS coordinates if available (Mode 1 - RECOMMENDED)
      if (deliveryMode === 'gps' && gpsCoords) {
        orderData.deliveryAddress.gpsCoordinates = gpsCoords;
      } else if (deliveryMode === 'manual' && zone) {
        // Add zone only in manual mode (Mode 2)
        orderData.deliveryAddress.zone = zone;
      }

      // Create order via API
      const response = await ordersService.createOrder(orderData);
      
      setOrderNumber(response.data.order.orderNumber);
      setIsSuccess(true);
      clearCart();
      
      toast({
        title: 'Commande passée !',
        description: `Commande N°${response.data.order.orderNumber} enregistrée. Rendez-vous sur "Mes commandes" pour suivre votre livraison !`,
        duration: 8000,
      });

      // Redirect to order tracking after 8 seconds
      setTimeout(() => {
        navigate('/orders');
      }, 8000);
    } catch (error) {
      console.error('Order error:', error);
      const errorMessage = error instanceof Error && 'response' in error 
        ? (error as { response?: { data?: { message?: string } } }).response?.data?.message 
        : 'Impossible de passer la commande';
      
      toast({
        title: 'Erreur',
        description: errorMessage,
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (isSuccess) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="text-center space-y-6 animate-scale-in">
          <div className="w-20 h-20 bg-success/10 rounded-full flex items-center justify-center mx-auto">
            <Check className="h-10 w-10 text-success" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-foreground mb-2">
              Commande enregistrée ! 🎉
            </h1>
            <p className="text-muted-foreground">
              Votre commande a été passée avec succès
            </p>
          </div>
          <div className="p-4 bg-muted rounded-xl">
            <p className="text-sm text-muted-foreground">Numéro de commande</p>
            <p className="font-mono font-bold text-lg text-foreground">
              {orderNumber}
            </p>
            <p className="text-xs text-muted-foreground mt-2">
              Suivez votre commande dans "Mes commandes"
            </p>
          </div>
          <Link
            to="/menu"
            className="inline-block px-8 py-4 bg-primary text-primary-foreground rounded-xl font-semibold hover:bg-primary/90 transition-colors"
          >
            Retour au menu
          </Link>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-background">
        <header className="p-4 border-b border-border flex items-center justify-between">
          <Link
            to="/menu"
            className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-5 w-5" />
            <span>Retour au menu</span>
          </Link>
          <ThemeToggle />
        </header>
        <div className="flex flex-col items-center justify-center py-20">
          <div className="text-6xl mb-4">🛒</div>
          <h1 className="text-2xl font-bold text-foreground mb-2">
            Votre panier est vide
          </h1>
          <p className="text-muted-foreground mb-6">
            Ajoutez des plats depuis le menu
          </p>
          <Link
            to="/menu"
            className="px-8 py-4 bg-primary text-primary-foreground rounded-xl font-semibold hover:bg-primary/90 transition-colors"
          >
            Voir le menu
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 glass border-b border-border">
        <div className="container flex items-center justify-between h-16">
          <Link
            to="/menu"
            className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-5 w-5" />
            <span>Menu</span>
          </Link>
          <h1 className="absolute left-1/2 -translate-x-1/2 font-bold text-foreground">
            Finaliser la commande
          </h1>
          <ThemeToggle />
        </div>
      </header>

      <main className="container py-6">
        <div className="grid lg:grid-cols-2 gap-8">
          {/* Cart Summary - Mobile (affiché en premier sur mobile) */}
          <div className="lg:hidden">
            <CartSummary 
              deliveryFee={deliveryFee} 
              hideTotal={!hasSelectedDelivery}
              hideButton
            />
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Delivery address */}
            <section className="card-elevated p-6 space-y-4">
              <h2 className="font-bold text-lg flex items-center gap-2">
                <MapPin className="h-5 w-5 text-primary" />
                Adresse de livraison
              </h2>

              {/* Delivery Mode Selection */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">
                  Mode de livraison
                </label>
                <div className="grid grid-cols-2 gap-4">
                  <button
                    type="button"
                    onClick={() => {
                      setDeliveryMode('gps');
                      setZone('');
                    }}
                    className={cn(
                      "flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all",
                      deliveryMode === 'gps'
                        ? "border-primary bg-primary/5"
                        : "border-border hover:border-primary/50"
                    )}
                  >
                    <Navigation className={cn(
                      "h-6 w-6",
                      deliveryMode === 'gps' ? "text-primary" : "text-muted-foreground"
                    )} />
                    <span className={cn(
                      "font-medium text-sm",
                      deliveryMode === 'gps' ? "text-primary" : "text-muted-foreground"
                    )}>
                      GPS (Recommandé)
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setDeliveryMode('manual');
                      setGpsCoords(null);
                      setDistance(null);
                      setEstimatedTime(null);
                    }}
                    className={cn(
                      "flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all",
                      deliveryMode === 'manual'
                        ? "border-primary bg-primary/5"
                        : "border-border hover:border-primary/50"
                    )}
                  >
                    <MapPin className={cn(
                      "h-6 w-6",
                      deliveryMode === 'manual' ? "text-primary" : "text-muted-foreground"
                    )} />
                    <span className={cn(
                      "font-medium text-sm",
                      deliveryMode === 'manual' ? "text-primary" : "text-muted-foreground"
                    )}>
                      Manuel
                    </span>
                  </button>
                </div>
              </div>

              {/* GPS Mode */}
              {deliveryMode === 'gps' && (
                <div className="space-y-3">
                  <button
                    type="button"
                    onClick={getUserLocation}
                    disabled={isGettingLocation}
                    className="w-full px-4 py-3 bg-primary/10 text-primary rounded-xl font-medium hover:bg-primary/20 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {isGettingLocation ? (
                      <>
                        <Loader2 className="h-5 w-5 animate-spin" />
                        Obtention de la position...
                      </>
                    ) : (
                      <>
                        <Navigation className="h-5 w-5" />
                        {gpsCoords ? 'Actualiser ma position' : 'Activer la géolocalisation'}
                      </>
                    )}
                  </button>

                  {gpsCoords && distance && (
                    <div className="p-4 bg-success/10 rounded-xl space-y-1">
                      <p className="text-sm font-medium text-success">✓ Position enregistrée</p>
                      <p className="text-sm text-muted-foreground">
                        Distance: {distance.toFixed(1)} km
                        {estimatedTime && ` • Temps estimé: ~${estimatedTime} min`}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Manual Mode - Zone Selection */}
              {deliveryMode === 'manual' && (
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">
                    Zone / Quartier *
                  </label>
                  {isLoadingZones ? (
                    <div className="w-full px-4 py-3 bg-muted rounded-xl flex items-center justify-center">
                      <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                    </div>
                  ) : (
                    <select
                      value={zone}
                      onChange={(e) => setZone(e.target.value)}
                      className="w-full px-4 py-3 bg-muted rounded-xl border-2 border-transparent outline-none focus:border-primary focus:bg-background transition-all"
                      required
                    >
                      <option value="">Sélectionnez votre zone</option>
                      {zones.filter(z => z.isActive).map((z) => (
                        <option key={z._id} value={z.name}>
                          {z.name} ({z.deliveryFee} FCFA)
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              )}

              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">
                  Point de repère *
                </label>
                <input
                  type="text"
                  value={landmark}
                  onChange={(e) => setLandmark(e.target.value)}
                  placeholder="Ex: Face à la pharmacie du coin"
                  className="w-full px-4 py-3 bg-muted rounded-xl border-2 border-transparent outline-none focus:border-primary focus:bg-background transition-all"
                  required
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">
                  Instructions de livraison (optionnel)
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Ex: Sonner 2 fois, sans piment..."
                  rows={2}
                  className="w-full px-4 py-3 bg-muted rounded-xl border-2 border-transparent outline-none focus:border-primary focus:bg-background transition-all resize-none"
                />
              </div>
            </section>

            {/* Submit - Mobile only */}
            <div className="lg:hidden space-y-4">
              {/* Afficher le total récapitulatif avant le bouton */}
              {total !== null && (
                <div className="card-elevated p-4 space-y-3">
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Sous-total</span>
                      <span className="font-medium">{formatPrice(subtotal)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Livraison</span>
                      <span className="font-medium">{formatPrice(deliveryFee!)}</span>
                    </div>
                    <div className="flex justify-between pt-2 border-t border-border">
                      <span className="font-bold">Total</span>
                      <span className="font-bold text-xl text-primary">{formatPrice(total)}</span>
                    </div>
                  </div>
                  <p className="text-xs text-center text-muted-foreground pt-2 border-t border-border">
                    💵 Paiement en cash à la livraison
                  </p>
                </div>
              )}
              
              <button
                type="submit"
                disabled={isLoading || !hasSelectedDelivery}
                className="w-full py-4 bg-primary text-primary-foreground rounded-xl font-semibold hover:bg-primary/90 transition-colors disabled:opacity-70"
              >
                {isLoading ? (
                  <Loader2 className="h-5 w-5 animate-spin mx-auto" />
                ) : !hasSelectedDelivery ? (
                  'Choisissez votre adresse'
                ) : (
                  `Passer la commande - ${formatPrice(total!)}`
                )}
              </button>
            </div>
          </form>

          {/* Cart summary - Desktop */}
          <div className="hidden lg:block">
            <div className="sticky top-24 space-y-4">
              <CartSummary 
                deliveryFee={deliveryFee} 
                hideTotal={!hasSelectedDelivery}
                hideButton
              />
              
              {/* Bouton unique en bas */}
              {total !== null && (
                <div className="card-elevated p-4 space-y-3">
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Sous-total</span>
                      <span className="font-medium">{formatPrice(subtotal)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Livraison</span>
                      <span className="font-medium">{formatPrice(deliveryFee!)}</span>
                    </div>
                    <div className="flex justify-between pt-2 border-t border-border">
                      <span className="font-bold">Total</span>
                      <span className="font-bold text-xl text-primary">{formatPrice(total)}</span>
                    </div>
                  </div>
                  
                  <p className="text-xs text-center text-muted-foreground border-t border-border pt-3">
                    💵 Paiement en cash à la livraison
                  </p>
                  
                  <button
                    onClick={handleSubmit}
                    disabled={isLoading || !hasSelectedDelivery}
                    className="w-full py-4 bg-primary text-primary-foreground rounded-xl font-semibold hover:bg-primary/90 transition-colors disabled:opacity-70"
                  >
                    {isLoading ? (
                      <Loader2 className="h-5 w-5 animate-spin mx-auto" />
                    ) : (
                      `Passer la commande - ${formatPrice(total)}`
                    )}
                  </button>
                </div>
              )}
              
              {!hasSelectedDelivery && (
                <div className="card-elevated p-4 text-center">
                  <p className="text-sm text-muted-foreground">
                    👈 Choisissez votre adresse de livraison pour continuer
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Cart;
