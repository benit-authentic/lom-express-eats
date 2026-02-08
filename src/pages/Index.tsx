import { Link, useNavigate } from 'react-router-dom';
import { useEffect } from 'react';
import { ArrowRight, Clock, MapPin, Sparkles } from 'lucide-react';
import { Header } from '@/components/Header';
import { useAuthStore } from '@/stores/authStore';
import heroFood from '@/assets/hero-food.jpg';
import logoCheft from '@/assets/logo-cheft.png';

const features = [
  {
    icon: '🍲',
    title: 'Cuisine locale',
    description: 'Savourez les meilleurs plats togolais préparés avec passion',
  },
  {
    icon: '⚡',
    title: 'Livraison rapide',
    description: 'Livré en 30 min ou moins dans tout Lomé',
  },
  {
    icon: '💳',
    title: 'Paiement facile',
    description: 'Cash ou Mobile Money, vous choisissez',
  },
  {
    icon: '⭐',
    title: 'Points fidélité',
    description: 'Gagnez des points à chaque commande',
  },
];

const popularDishes = [
  { name: 'Riz sauce arachide', price: 1500, emoji: '🥜' },
  { name: 'Poulet braisé', price: 3000, emoji: '🍗' },
  { name: 'Fufu + sauce graine', price: 2000, emoji: '🍛' },
  { name: 'Poisson grillé', price: 4500, emoji: '🐟' },
];

const Index = () => {
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuthStore();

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
          <div className="absolute inset-0 bg-gradient-to-r from-foreground/90 via-foreground/70 to-transparent" />
        </div>

        <div className="container relative py-20 md:py-32">
          <div className="max-w-xl space-y-6 animate-fade-up">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary/20 backdrop-blur rounded-full text-primary-foreground text-sm font-medium">
              <Sparkles className="h-4 w-4" />
              Livraison gratuite dès 5000 FCFA
            </div>
            
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold text-primary-foreground leading-tight">
              Les saveurs du<br />
              <span className="text-primary">Togo</span> à votre porte
            </h1>
            
            <p className="text-lg text-primary-foreground/80 max-w-md">
              Commandez vos plats togolais préférés et faites-vous livrer en quelques minutes à Lomé.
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
              Les plus commandés
            </h2>
            <p className="text-muted-foreground">
              Découvrez les favoris de nos clients
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
            {popularDishes.map((dish, index) => (
              <div
                key={index}
                className="card-elevated p-4 md:p-6 text-center group cursor-pointer"
              >
                <div className="text-5xl md:text-6xl mb-4 transition-transform duration-300 group-hover:scale-110">
                  {dish.emoji}
                </div>
                <h4 className="font-semibold text-foreground mb-1">{dish.name}</h4>
                <p className="text-primary font-bold">
                  {new Intl.NumberFormat('fr-TG').format(dish.price)} FCFA
                </p>
              </div>
            ))}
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

      {/* CTA Section */}
      <section className="py-16 bg-secondary">
        <div className="container text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-secondary-foreground mb-4">
            Vous avez un restaurant ?
          </h2>
          <p className="text-secondary-foreground/80 mb-8 max-w-md mx-auto">
            Rejoignez Lomé Food Express et touchez des milliers de clients affamés !
          </p>
          <Link
            to="/login"
            className="inline-flex items-center gap-2 px-8 py-4 bg-primary text-primary-foreground rounded-2xl font-semibold hover:bg-primary/90 transition-colors"
          >
            Devenir partenaire
            <ArrowRight className="h-5 w-5" />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 bg-foreground">
        <div className="container text-center text-primary-foreground/60 text-sm">
          <div className="flex items-center justify-center gap-3 mb-4">
            <img 
              src={logoCheft} 
              alt="Logo Cheft" 
              className="h-8 w-auto object-contain"
            />
            <span className="font-bold text-primary-foreground">
              Lomé Food Express
            </span>
          </div>
          <p className="text-xs text-primary-foreground/40">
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
