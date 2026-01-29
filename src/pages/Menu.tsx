import { useState, useMemo } from 'react';
import { Search, Filter } from 'lucide-react';
import { Header } from '@/components/Header';
import { MenuCard } from '@/components/MenuCard';
import { CartSummary } from '@/components/CartSummary';
import { MenuItem } from '@/types';
import { cn } from '@/lib/utils';

// Mock data - would come from API
const mockMenuItems: MenuItem[] = [
  {
    _id: '1',
    name: 'Riz sauce arachide',
    description: 'Délicieux riz blanc accompagné de notre sauce arachide maison, le plat préféré des Togolais',
    price: 1500,
    category: 'Plats',
    isAvailable: true,
    isFeatured: true,
    preparationTime: 20,
    image: 'https://images.unsplash.com/photo-1604329760661-e71dc83f8f26?w=600',
  },
  {
    _id: '2',
    name: 'Poulet braisé',
    description: 'Poulet fermier grillé aux épices africaines, servi avec alloco',
    price: 3500,
    category: 'Grillades',
    isAvailable: true,
    isFeatured: true,
    preparationTime: 30,
    image: 'https://images.unsplash.com/photo-1532550907401-a500c9a57435?w=600',
  },
  {
    _id: '3',
    name: 'Fufu + sauce graine',
    description: 'Fufu traditionnel accompagné de sauce graine aux crabes frais',
    price: 2500,
    category: 'Plats',
    isAvailable: true,
    preparationTime: 25,
    image: 'https://images.unsplash.com/photo-1574484284002-952d92456975?w=600',
  },
  {
    _id: '4',
    name: 'Poisson braisé',
    description: 'Tilapia frais grillé aux épices locales, servi avec atiéké',
    price: 4500,
    category: 'Grillades',
    isAvailable: true,
    preparationTime: 35,
    image: 'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?w=600',
  },
  {
    _id: '5',
    name: 'Jus de bissap',
    description: 'Boisson rafraîchissante à base de fleurs d\'hibiscus',
    price: 500,
    category: 'Boissons',
    isAvailable: true,
    image: 'https://images.unsplash.com/photo-1558642452-9d2a7deb7f62?w=600',
  },
  {
    _id: '6',
    name: 'Alloco',
    description: 'Bananes plantain frites dorées, croustillantes à souhait',
    price: 800,
    category: 'Accompagnements',
    isAvailable: true,
    image: 'https://images.unsplash.com/photo-1528751014936-863e6e7a319c?w=600',
  },
  {
    _id: '7',
    name: 'Akpan',
    description: 'Boisson traditionnelle togolaise à base de maïs fermenté',
    price: 400,
    category: 'Boissons',
    isAvailable: false,
    image: 'https://images.unsplash.com/photo-1481671703460-040cb8a2d909?w=600',
  },
  {
    _id: '8',
    name: 'Akoumé + sauce gombo',
    description: 'Pâte de maïs avec sauce gombo fraîche et poisson fumé',
    price: 1800,
    category: 'Plats',
    isAvailable: true,
    preparationTime: 20,
    image: 'https://images.unsplash.com/photo-1567982047351-76b6f93e38ee?w=600',
  },
];

const categories = ['Tout', 'Plats', 'Grillades', 'Accompagnements', 'Boissons'];

const Menu = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Tout');
  const [showFilters, setShowFilters] = useState(false);

  const filteredItems = useMemo(() => {
    return mockMenuItems.filter((item) => {
      const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.description.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = selectedCategory === 'Tout' || item.category === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [searchQuery, selectedCategory]);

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
              key={category}
              onClick={() => setSelectedCategory(category)}
              className={cn(
                "px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors",
                selectedCategory === category
                  ? "bg-primary text-primary-foreground"
                  : "bg-card border border-border hover:border-primary"
              )}
            >
              {category}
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
                  key={category}
                  onClick={() => setSelectedCategory(category)}
                  className={cn(
                    "block w-full text-left px-4 py-2.5 rounded-xl text-sm font-medium transition-colors",
                    selectedCategory === category
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted"
                  )}
                >
                  {category}
                </button>
              ))}
            </div>
          </aside>

          {/* Main content */}
          <div className="flex-1">
            {/* Featured section */}
            {featuredItems.length > 0 && selectedCategory === 'Tout' && !searchQuery && (
              <section className="mb-8">
                <h2 className="text-xl font-bold text-foreground mb-4 flex items-center gap-2">
                  ⭐ Les plus populaires
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {featuredItems.map((item) => (
                    <MenuCard key={item._id} item={item} />
                  ))}
                </div>
              </section>
            )}

            {/* All items */}
            <section>
              {searchQuery || selectedCategory !== 'Tout' ? (
                <h2 className="text-xl font-bold text-foreground mb-4">
                  {filteredItems.length} résultat{filteredItems.length > 1 ? 's' : ''}
                  {selectedCategory !== 'Tout' && ` dans "${selectedCategory}"`}
                </h2>
              ) : (
                <h2 className="text-xl font-bold text-foreground mb-4">
                  Tout le menu
                </h2>
              )}

              {filteredItems.length === 0 ? (
                <div className="text-center py-16">
                  <div className="text-5xl mb-4">🔍</div>
                  <p className="text-muted-foreground">Aucun plat trouvé</p>
                  <button
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedCategory('Tout');
                    }}
                    className="mt-4 text-primary font-medium hover:underline"
                  >
                    Réinitialiser les filtres
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {(searchQuery || selectedCategory !== 'Tout' ? filteredItems : regularItems).map((item) => (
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
