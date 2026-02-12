import { useState, useMemo, useEffect } from 'react';
import { Search, Filter } from 'lucide-react';
import { Header } from '@/components/Header';
import { MenuCard } from '@/components/MenuCard';
import { CartSummary } from '@/components/CartSummary';
import { MenuItem, MenuItemUpdate } from '@/types';
import { cn } from '@/lib/utils';
import { menuService } from '@/api';
import { toast } from '@/hooks/use-toast';
import { getSocket, initSocket } from '@/socket/socket';
import { useAuthStore } from '@/stores/authStore';

const categories = [
  { label: 'Tout', value: '' },
  { label: 'Plats', value: 'plat' },
  { label: 'Grillades', value: 'grillade' },
  { label: 'Accompagnements', value: 'accompagnement' },
  { label: 'Packs', value: 'pack' },
  { label: 'Boissons', value: 'boisson' },
  { label: 'Desserts', value: 'dessert' },
];

const Menu = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { token } = useAuthStore();

  // Fetch menu items from API
  useEffect(() => {
    const fetchMenu = async () => {
      try {
        setIsLoading(true);
        const params = selectedCategory ? { category: selectedCategory } : undefined;
        const response = await menuService.getMenu(params);
        setMenuItems(response.data.menuItems || []);
      } catch (error) {
        console.error('Error fetching menu:', error);
        toast({
          title: 'Erreur',
          description: 'Impossible de charger le menu. Veuillez réessayer.',
          variant: 'destructive',
        });
      } finally {
        setIsLoading(false);
      }
    };

    fetchMenu();
  }, [selectedCategory]);

  // Socket: Real-time menu updates
  useEffect(() => {
    // Initialiser le socket si l'utilisateur est connecté
    if (token) {
      initSocket(token);
    }
    
    const socket = getSocket();
    
    if (!socket) {
      // Pas de socket = utilisateur non connecté, c'est normal pour la page menu publique
      return;
    }

    console.log('🔌 Socket prêt, abonnement aux updates menu...');
    
    // 1. S'abonner aux mises à jour
    socket.emit('joinMenuUpdates');
    
    // 2. Écouter les changements
    const handleMenuUpdate = (data: MenuItemUpdate) => {
      console.log('🔔 Notification reçue:', data);
      // data: { menuItemId, name, isAvailable }
      
      // Mettre à jour l'état local
      setMenuItems(prev => 
        prev.map(item => 
          item._id === data.menuItemId 
            ? { ...item, isAvailable: data.isAvailable }
            : item
        )
      );
      
      // Optionnel: Afficher un toast
      toast({
        title: data.isAvailable ? '✅ Disponible' : '❌ Indisponible',
        description: `${data.name} est maintenant ${data.isAvailable ? 'disponible' : 'indisponible'}`,
      });
    };
    
    socket.on('menuItemUpdate', handleMenuUpdate);
    
    // 3. Cleanup au démontage
    return () => {
      socket.emit('leaveMenuUpdates');
      socket.off('menuItemUpdate', handleMenuUpdate);
      console.log('🔌 Désabonnement du menu');
    };
  }, [token]);

  const filteredItems = useMemo(() => {
    return menuItems.filter((item) => {
      const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.description.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesSearch;
    });
  }, [menuItems, searchQuery]);

  const featuredItems = filteredItems.filter((item) => item.isFeatured);
  const regularItems = filteredItems.filter((item) => !item.isFeatured);

  return (
    <div className="min-h-screen bg-background pb-24">
      <Header />

      <main className="container py-6">
        {/* Search & Filter */}
        <div className="flex items-center gap-3 mb-6">
          <div className="flex-1 relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher un plat..."
              className="w-full pl-12 pr-4 py-3 bg-card rounded-xl border border-border outline-none focus:border-primary transition-colors"
            />
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={cn(
              "p-3 rounded-xl border transition-colors",
              showFilters
                ? "bg-primary text-primary-foreground border-primary"
                : "bg-card border-border hover:border-primary"
            )}
          >
            <Filter className="h-5 w-5" />
          </button>
        </div>

        {/* Categories */}
        <div className={cn(
          "flex gap-2 overflow-x-auto scrollbar-hide pb-4 mb-6",
          !showFilters && "md:hidden"
        )}>
          {categories.map((category) => (
            <button
              key={category.value}
              onClick={() => setSelectedCategory(category.value)}
              className={cn(
                "px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors",
                selectedCategory === category.value
                  ? "bg-primary text-primary-foreground"
                  : "bg-card border border-border hover:border-primary"
              )}
            >
              {category.label}
            </button>
          ))}
        </div>

        {/* Desktop: Categories sidebar + Grid */}
        <div className="flex gap-8">
          {/* Sidebar - Desktop only */}
          <aside className="hidden md:block w-48 shrink-0">
            <div className="sticky top-24 space-y-2">
              <h3 className="font-semibold text-muted-foreground text-sm uppercase tracking-wider mb-4">
                Catégories
              </h3>
              {categories.map((category) => (
                <button
                  key={category.value}
                  onClick={() => setSelectedCategory(category.value)}
                  className={cn(
                    "block w-full text-left px-4 py-2.5 rounded-xl text-sm font-medium transition-colors",
                    selectedCategory === category.value
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted"
                  )}
                >
                  {category.label}
                </button>
              ))}
            </div>
          </aside>

          {/* Main content */}
          <div className="flex-1">
            {/* Featured section */}
            {featuredItems.length > 0 && selectedCategory === '' && !searchQuery && (
              <section className="mb-8">
                <h2 className="text-xl font-bold text-foreground mb-5 flex items-center gap-2">
                  ⭐ Les plus populaires
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                  {featuredItems.map((item) => (
                    <MenuCard key={item._id} item={item} />
                  ))}
                </div>
              </section>
            )}

            {/* All items */}
            <section>
              {searchQuery || selectedCategory !== '' ? (
                <h2 className="text-xl font-bold text-foreground mb-5">
                  {filteredItems.length} résultat{filteredItems.length > 1 ? 's' : ''}
                  {selectedCategory !== '' && ` dans "${categories.find(c => c.value === selectedCategory)?.label}"`}
                </h2>
              ) : (
                <h2 className="text-xl font-bold text-foreground mb-5">
                  Tout le menu
                </h2>
              )}

              {isLoading ? (
                <div className="flex items-center justify-center py-16">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
                </div>
              ) : filteredItems.length === 0 ? (
                <div className="text-center py-16">
                  <div className="text-5xl mb-4">🔍</div>
                  <p className="text-muted-foreground">Aucun plat trouvé</p>
                  <button
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedCategory('');
                    }}
                    className="mt-4 text-primary font-medium hover:underline"
                  >
                    Réinitialiser les filtres
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                  {(searchQuery || selectedCategory !== '' ? filteredItems : regularItems).map((item) => (
                    <MenuCard key={item._id} item={item} />
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Cart sidebar - Desktop only */}
          <aside className="hidden lg:block w-80 shrink-0">
            <div className="sticky top-24">
              <CartSummary />
            </div>
          </aside>
        </div>
      </main>

      {/* Mobile cart button */}
      <CartSummary compact className="lg:hidden" />
    </div>
  );
};

export default Menu;
