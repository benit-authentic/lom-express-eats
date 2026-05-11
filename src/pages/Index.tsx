import { Link, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { ArrowRight, Clock, CreditCard, MapPin, Sparkles, Star, Utensils, UtensilsCrossed, Zap } from 'lucide-react';
import { Header } from '@/components/Header';
import { useAuthStore } from '@/stores/authStore';
import { menuService, MenuItem } from '@/api/menu.service';
import heroFood from '@/assets/hero-food.jpg';
import logoCheft from '@/assets/logo-cheft.png';

const features = [
  {
    icon: <UtensilsCrossed className="h-8 w-8 text-primary" />,
    title: 'Cuisine locale',
    description: 'Les meilleurs plats préparés avec passion par CHEF T',
  },
  {
    icon: <Zap className="h-8 w-8 text-primary" />,
    title: 'Livraison rapide',
    description: 'Livré en 30 min ou moins dans tout Lomé',
  },
  {
    icon: <CreditCard className="h-8 w-8 text-primary" />,
    title: 'Paiement facile',
    description: 'Cash ou Mobile Money, vous choisissez',
  },
  {
    icon: <Star className="h-8 w-8 text-primary" />,
    title: 'Points fidélité',
    description: 'Gagnez des points à chaque commande',
  },
];

const Index = () => {
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuthStore();
  const [featuredItems, setFeaturedItems] = useState<MenuItem[]>([]);

  // Charger des plats du menu pour la vitrine
  useEffect(() => {
    const loadMenuItems = async () => {
      try {
        const response = await menuService.getMenu({ isAvailable: true });
        const items = response.data?.menuItems || [];
        console.log('📋 Plats chargés:', items.length);
        // Mélanger et prendre 4 plats aléatoires
        const shuffled = [...items].sort(() => Math.random() - 0.5);
        setFeaturedItems(shuffled.slice(0, 4));
      } catch (error) {
        console.error('Erreur lors du chargement du menu:', error);
      }
    };

    loadMenuItems();
  }, []);

  // Rediriger chaque utilisateur vers sa page appropriée selon son rôle
  useEffect(() => {
    if (isAuthenticated && user) {
      switch (user.role) {
        case 'delivery-driver':
          navigate('/delivery-dashboard');
          break;
        case 'restaurant':
          navigate('/dashboard');
          break;
        case 'client':
        default:
          navigate('/menu');
          break;
      }
    }
  }, [isAuthenticated, user, navigate]);

  return (
    <div className="min-h-screen bg-background">
      <Header />

      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0">
          <img
            src={heroFood}
            alt="Cuisine togolaise"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/70 to-transparent" />
        </div>

        <div className="container relative py-20 md:py-32">
          <div className="max-w-xl space-y-6 animate-fade-up">
            {/* <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary/20 backdrop-blur rounded-full text-primary-foreground text-sm font-medium">
              <Sparkles className="h-4 w-4" />
              Livraison gratuite dès 5000 FCFA
            </div> */}
            
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold text-primary-foreground leading-tight">
              Les saveurs de<br />
              <span className="text-primary">CHEF T</span> à votre porte
            </h1>
            
            <p className="text-lg text-primary-foreground/80 max-w-md">
              Découvrez les délicieux plats de CHEF T et faites-vous livrer en quelques minutes à Lomé.
            </p>

            <div className="flex flex-wrap gap-4">
              <Link
                to="/menu"
                className="btn-hero inline-flex items-center gap-2"
              >
                Voir le menu
                <ArrowRight className="h-5 w-5" />
              </Link>
              
              <Link
                to="/login"
                className="px-8 py-4 rounded-2xl font-semibold text-primary-foreground border-2 border-primary-foreground/30 hover:bg-primary-foreground/10 transition-colors"
              >
                Se connecter
              </Link>
            </div>

            <div className="flex items-center gap-6 pt-4 text-primary-foreground/70 text-sm">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-primary" />
                <span>30 min en moyenne</span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-primary" />
                <span>Tout Lomé</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-16 bg-background">
        <div className="container">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {features.map((feature, index) => (
              <div
                key={index}
                className="card-elevated p-6 text-center space-y-3"
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <div className="text-4xl">{feature.icon}</div>
                <h3 className="font-bold text-foreground">{feature.title}</h3>
                <p className="text-sm text-muted-foreground">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Popular dishes preview */}
      <section className="py-16 bg-muted/50">
        <div className="container">
          <div className="text-center mb-10">
            <h2 className="text-3xl font-bold text-foreground mb-2">
              Notre menu
            </h2>
            <p className="text-muted-foreground">
              Découvrez quelques-uns de nos délicieux plats
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
            {featuredItems.length > 0 ? (
              featuredItems.map((item) => (
                <Link
                  key={item._id}
                  to="/menu"
                  className="card-elevated p-4 md:p-6 text-center group cursor-pointer hover:shadow-xl transition-shadow"
                >
                  {item.imageUrl ? (
                    <div className="w-full aspect-square mb-4 overflow-hidden rounded-lg">
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110"
                      />
                    </div>
                  ) : (
                    <div className="flex items-center justify-center w-full aspect-square mb-4 bg-muted rounded-lg transition-transform duration-300 group-hover:scale-110">
                      <Utensils className="h-16 w-16 text-muted-foreground" />
                    </div>
                  )}
                  <h4 className="font-semibold text-foreground mb-1 line-clamp-2">{item.name}</h4>
                  <p className="text-primary font-bold">
                    {new Intl.NumberFormat('fr-TG').format(item.price)} FCFA
                  </p>
                </Link>
              ))
            ) : (
              // Affichage de skeleton loading
              [1, 2, 3, 4].map((i) => (
                <div key={i} className="card-elevated p-4 md:p-6 text-center animate-pulse">
                  <div className="w-full aspect-square mb-4 bg-muted rounded-lg"></div>
                  <div className="h-4 bg-muted rounded mb-2"></div>
                  <div className="h-4 bg-muted rounded w-20 mx-auto"></div>
                </div>
              ))
            )}
          </div>

          <div className="text-center mt-10">
            <Link
              to="/menu"
              className="btn-hero inline-flex items-center gap-2"
            >
              Découvrir tout le menu
              <ArrowRight className="h-5 w-5" />
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 bg-sidebar-background">
        <div className="container text-center text-sidebar-foreground/60 text-sm">
          <div className="flex items-center justify-center gap-3 mb-4">
            <span className="inline-flex items-center justify-center rounded-sm bg-white p-0.5">
              <img 
                src={logoCheft} 
                alt="Logo Cheft" 
                className="h-8 w-auto object-contain"
              />
            </span>
            <span className="font-bold text-sidebar-foreground">
              Lomé Food Express
            </span>
          </div>
          <p className="text-xs text-sidebar-foreground/40">
            Développé par{' '}
            <a 
              href="https://www.linkedin.com/in/benit-edouh-sewa/" 
              target="_blank" 
              rel="noopener noreferrer"
              className="hover:text-primary transition-colors"
            >
              Bénit EDOUH-SEWA
            </a>
          </p>
        </div>
      </footer>
    </div>
  );
};

export default Index;
