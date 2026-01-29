import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, MapPin, CreditCard, Banknote, Loader2, Check } from 'lucide-react';
import { useCartStore } from '@/stores/cartStore';
import { useAuthStore } from '@/stores/authStore';
import { CartSummary } from '@/components/CartSummary';
import { toast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

const DELIVERY_FEE = 500;

const zones = [
  'Hédzranawoé',
  'Tokoin',
  'Bè',
  'Adidogomé',
  'Agoè',
  'Kégué',
  'Nyékonakpoè',
  'Kodjoviakopé',
  'Autre',
];

type PaymentMethod = 'cash' | 'mobile_money';

const Cart = () => {
  const navigate = useNavigate();
  const { items, getSubtotal, clearCart } = useCartStore();
  const { isAuthenticated } = useAuthStore();
  
  const [zone, setZone] = useState('');
  const [landmark, setLandmark] = useState('');
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const subtotal = getSubtotal();
  const total = subtotal + DELIVERY_FEE;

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

    if (!zone || !landmark) {
      toast({
        title: 'Adresse incomplète',
        description: 'Veuillez renseigner votre zone et point de repère',
        variant: 'destructive',
      });
      return;
    }

    setIsLoading(true);

    // Simulate API call
    try {
      await new Promise((resolve) => setTimeout(resolve, 2000));
      
      setIsSuccess(true);
      clearCart();
      
      toast({
        title: 'Commande passée !',
        description: 'Votre commande a été envoyée au restaurant',
      });
    } catch (error) {
      toast({
        title: 'Erreur',
        description: 'Une erreur est survenue',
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
              Commande confirmée ! 🎉
            </h1>
            <p className="text-muted-foreground">
              Votre commande est en cours de préparation
            </p>
          </div>
          <div className="p-4 bg-muted rounded-xl">
            <p className="text-sm text-muted-foreground">Numéro de commande</p>
            <p className="font-mono font-bold text-lg text-foreground">
              ORD-{Date.now().toString().slice(-6)}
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
        <header className="p-4 border-b border-border">
          <Link
            to="/menu"
            className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-5 w-5" />
            <span>Retour au menu</span>
          </Link>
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
        <div className="container flex items-center h-16">
          <Link
            to="/menu"
            className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-5 w-5" />
            <span>Menu</span>
          </Link>
          <h1 className="flex-1 text-center font-bold text-foreground">
            Finaliser la commande
          </h1>
          <div className="w-20" />
        </div>
      </header>

      <main className="container py-6">
        <div className="grid lg:grid-cols-2 gap-8">
          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Delivery address */}
            <section className="card-elevated p-6 space-y-4">
              <h2 className="font-bold text-lg flex items-center gap-2">
                <MapPin className="h-5 w-5 text-primary" />
                Adresse de livraison
              </h2>

              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">
                  Zone / Quartier *
                </label>
                <select
                  value={zone}
                  onChange={(e) => setZone(e.target.value)}
                  className="w-full px-4 py-3 bg-muted rounded-xl border-2 border-transparent outline-none focus:border-primary focus:bg-background transition-all"
                  required
                >
                  <option value="">Sélectionnez votre zone</option>
                  {zones.map((z) => (
                    <option key={z} value={z}>
                      {z}
                    </option>
                  ))}
                </select>
              </div>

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

            {/* Payment method */}
            <section className="card-elevated p-6 space-y-4">
              <h2 className="font-bold text-lg flex items-center gap-2">
                <CreditCard className="h-5 w-5 text-primary" />
                Mode de paiement
              </h2>

              <div className="grid grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('cash')}
                  className={cn(
                    "flex flex-col items-center gap-3 p-4 rounded-xl border-2 transition-all",
                    paymentMethod === 'cash'
                      ? "border-primary bg-primary/5"
                      : "border-border hover:border-primary/50"
                  )}
                >
                  <Banknote className={cn(
                    "h-8 w-8",
                    paymentMethod === 'cash' ? "text-primary" : "text-muted-foreground"
                  )} />
                  <span className={cn(
                    "font-medium",
                    paymentMethod === 'cash' ? "text-primary" : "text-muted-foreground"
                  )}>
                    Cash
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod('mobile_money')}
                  className={cn(
                    "flex flex-col items-center gap-3 p-4 rounded-xl border-2 transition-all",
                    paymentMethod === 'mobile_money'
                      ? "border-primary bg-primary/5"
                      : "border-border hover:border-primary/50"
                  )}
                >
                  <span className="text-3xl">📱</span>
                  <span className={cn(
                    "font-medium",
                    paymentMethod === 'mobile_money' ? "text-primary" : "text-muted-foreground"
                  )}>
                    Mobile Money
                  </span>
                </button>
              </div>
            </section>

            {/* Submit - Mobile only */}
            <div className="lg:hidden">
              <div className="flex justify-between mb-4 text-lg">
                <span className="font-bold">Total</span>
                <span className="font-bold text-primary">{formatPrice(total)}</span>
              </div>
              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-4 bg-primary text-primary-foreground rounded-xl font-semibold hover:bg-primary/90 transition-colors disabled:opacity-70"
              >
                {isLoading ? (
                  <Loader2 className="h-5 w-5 animate-spin mx-auto" />
                ) : (
                  'Confirmer la commande'
                )}
              </button>
            </div>
          </form>

          {/* Cart summary - Desktop */}
          <div className="hidden lg:block">
            <div className="sticky top-24 space-y-4">
              <CartSummary />
              <button
                onClick={handleSubmit}
                disabled={isLoading}
                className="w-full py-4 bg-primary text-primary-foreground rounded-xl font-semibold hover:bg-primary/90 transition-colors disabled:opacity-70"
              >
                {isLoading ? (
                  <Loader2 className="h-5 w-5 animate-spin mx-auto" />
                ) : (
                  'Confirmer la commande'
                )}
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Cart;
