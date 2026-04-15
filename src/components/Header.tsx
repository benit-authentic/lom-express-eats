import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ShoppingCart, User, Menu, X, LayoutDashboard, ClipboardList, LogOut, ChevronDown, Star, UtensilsCrossed } from 'lucide-react';
import { useState } from 'react';
import { useCartStore } from '@/stores/cartStore';
import { useAuthStore } from '@/stores/authStore';
import { cn } from '@/lib/utils';
import logoCheft from '@/assets/logo-cheft.png';
import { toast } from '@/hooks/use-toast';
import { disconnectSocket } from '@/socket/socket';
import { ThemeToggle } from '@/components/ThemeToggle';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export const Header = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const totalItems = useCartStore((state) => state.getTotalItems());
  const { isAuthenticated, user, logout } = useAuthStore();

  // Fonction de déconnexion améliorée
  const handleLogout = () => {
    // 1. Déconnecter le socket
    disconnectSocket();
    
    // 2. Déconnecter l'utilisateur
    logout();
    
    // 3. Afficher un toast de confirmation
    toast({
      title: '✅ Déconnexion réussie',
      description: 'À bientôt !',
    });
    
    // 4. Rediriger vers la page d'accueil
    navigate('/');
    
    // 5. Fermer le menu mobile si ouvert
    setMobileMenuOpen(false);
  };

  // Navigation links dynamiques basés sur le rôle
  const getNavLinks = () => {
    const links = [
      { to: '/menu', label: 'Menu', icon: UtensilsCrossed },
      { to: '/cart', label: 'Panier', icon: ShoppingCart },
    ];
    
    // Ajouter "Mes commandes" seulement pour les clients authentifiés
    if (isAuthenticated && user?.role === 'client') {
      links.push({ to: '/orders', label: 'Mes commandes', icon: ClipboardList });
    }
    
    return links;
  };

  const navLinks = getNavLinks();
  const isActive = (path: string) => location.pathname === path;

  return (
    <header className="sticky top-0 z-50 glass border-b border-border/50">
      <div className="container flex items-center justify-between h-16">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-3 group">
          <span className="inline-flex items-center justify-center rounded-sm bg-white p-0.5">
            <img 
              src={logoCheft} 
              alt="Logo Cheft" 
              className="h-10 w-auto object-contain transition-transform group-hover:scale-110 duration-300"
            />
          </span>
          <span className="font-bold text-lg text-foreground">
            Lomé Food <span className="text-primary">Express</span>
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-1">
          {navLinks.map((link) => {
            const Icon = link.icon;
            return (
              <Link
                key={link.to}
                to={link.to}
                className={cn(
                  "flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200",
                  isActive(link.to)
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted hover:scale-105"
                )}
              >
                <Icon className="h-4 w-4" />
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2">
          {/* Theme Toggle */}
          <ThemeToggle />

          {/* Loyalty Points (Client only) */}
          {isAuthenticated && user?.role === 'client' && (
            <div className="hidden sm:flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gradient-to-r from-amber-500/10 to-orange-500/10 border border-amber-500/20">
              <Star className="h-4 w-4 text-amber-600 fill-amber-600" />
              <span className="text-sm font-bold text-amber-700">{user?.loyaltyPoints || 0}</span>
            </div>
          )}

          {/* Cart - Mobile uniquement (desktop utilise la nav centrale) */}
          <Link
            to="/cart"
            className="md:hidden relative p-2.5 rounded-xl bg-muted hover:bg-primary/10 hover:scale-105 transition-all duration-200 group"
          >
            <ShoppingCart className="h-5 w-5 text-foreground group-hover:text-primary transition-colors" />
            {totalItems > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 bg-gradient-to-r from-primary to-primary/80 text-primary-foreground text-xs font-bold rounded-full flex items-center justify-center shadow-lg animate-bounce">
                {totalItems}
              </span>
            )}
          </Link>

          {/* User / Auth */}
          {isAuthenticated ? (
            <div className="hidden md:flex items-center gap-2">
              {user?.role === 'client' && (
                <Link
                  to="/orders"
                  className="p-2.5 rounded-xl bg-muted hover:bg-muted/80 transition-colors"
                  title="Mes commandes"
                >
                  <ClipboardList className="h-5 w-5" />
                </Link>
              )}
              {user?.role === 'restaurant' && (
                <Link
                  to="/dashboard"
                  className="p-2.5 rounded-xl bg-secondary text-secondary-foreground hover:bg-secondary/90 transition-colors"
                >
                  <LayoutDashboard className="h-5 w-5" />
                </Link>
              )}
              {user?.role === 'admin' && (
                <Link
                  to="/dashboard"
                  className="p-2.5 rounded-xl bg-secondary text-secondary-foreground hover:bg-secondary/90 transition-colors"
                  title="Dashboard"
                >
                  <LayoutDashboard className="h-5 w-5" />
                </Link>
              )}
              <DropdownMenu open={userMenuOpen} onOpenChange={setUserMenuOpen}>
                <DropdownMenuTrigger asChild>
                  <button 
                    className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium text-foreground hover:bg-muted transition-colors"
                    onMouseEnter={() => setUserMenuOpen(true)}
                    onMouseLeave={() => setUserMenuOpen(false)}
                  >
                    <User className="h-4 w-4" />
                    <span>{user?.name}</span>
                    <ChevronDown className="h-4 w-4 opacity-50" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent 
                  align="end" 
                  className="w-56"
                  onMouseEnter={() => setUserMenuOpen(true)}
                  onMouseLeave={() => setUserMenuOpen(false)}
                >
                  <div className="px-2 py-1.5">
                    <p className="text-sm font-medium">{user?.name}</p>
                    <p className="text-xs text-muted-foreground">{user?.email || user?.phone}</p>
                  </div>
                  <DropdownMenuSeparator />
                  {user?.role === 'client' && (
                    <>
                      <DropdownMenuItem asChild>
                        <Link to="/orders" className="cursor-pointer">
                          <ClipboardList className="mr-2 h-4 w-4" />
                          Mes commandes
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                    </>
                  )}
                  {(user?.role === 'restaurant' || user?.role === 'admin') && (
                    <>
                      <DropdownMenuItem asChild>
                        <Link to="/dashboard" className="cursor-pointer">
                          <LayoutDashboard className="mr-2 h-4 w-4" />
                          Dashboard
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                    </>
                  )}
                  <DropdownMenuItem
                    onClick={handleLogout}
                    className="cursor-pointer text-destructive focus:text-destructive"
                  >
                    <LogOut className="mr-2 h-4 w-4" />
                    Déconnexion
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          ) : (
            <>
              {/* Desktop */}
              <Link
                to="/login"
                className="hidden md:flex items-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground rounded-xl font-medium hover:bg-primary/90 transition-colors shadow-lg hover:shadow-xl hover:scale-105 transition-all duration-200"
              >
                <User className="h-4 w-4" />
                Connexion
              </Link>
              {/* Mobile - Bouton visible en permanence */}
              <Link
                to="/login"
                className="md:hidden flex items-center gap-2 px-3 py-2 bg-primary text-primary-foreground rounded-xl text-sm font-medium hover:bg-primary/90 transition-colors"
              >
                <User className="h-4 w-4" />
                <span className="hidden sm:inline">Connexion</span>
              </Link>
            </>
          )}

          {/* Mobile menu button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2.5 rounded-xl bg-muted hover:bg-muted/80 transition-colors"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-border bg-card animate-fade-in">
          <nav className="container py-4 space-y-1">
            {navLinks.map((link) => {
              const Icon = link.icon;
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  onClick={() => setMobileMenuOpen(false)}
                  className={cn(
                    "flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors",
                    isActive(link.to)
                      ? "bg-primary/10 text-primary"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted"
                  )}
                >
                  <Icon className="h-5 w-5" />
                  {link.label}
                </Link>
              );
            })}
            
            {isAuthenticated ? (
              <>
                <div className="px-4 py-3 border-t border-border mt-2 pt-4">
                  <p className="text-sm font-medium text-foreground">{user?.name}</p>
                  <p className="text-xs text-muted-foreground">{user?.email || user?.phone}</p>
                  {user?.role === 'client' && (
                    <div className="flex items-center gap-1.5 mt-2 px-2 py-1 rounded-lg bg-gradient-to-r from-amber-500/10 to-orange-500/10 border border-amber-500/20 w-fit">
                      <Star className="h-3.5 w-3.5 text-amber-600 fill-amber-600" />
                      <span className="text-xs font-bold text-amber-700">{user?.loyaltyPoints || 0} pts</span>
                    </div>
                  )}
                </div>
                {(user?.role === 'restaurant' || user?.role === 'admin') && (
                  <Link
                    to="/dashboard"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                  >
                    <LayoutDashboard className="h-5 w-5" />
                    Dashboard
                  </Link>
                )}
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-3 w-full text-left px-4 py-3 rounded-xl text-sm font-medium text-destructive hover:bg-destructive/10 transition-colors"
                >
                  <LogOut className="h-5 w-5" />
                  Déconnexion
                </button>
              </>
            ) : (
              <Link
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-medium bg-primary text-primary-foreground hover:bg-primary/90 transition-colors mt-2"
              >
                <User className="h-4 w-4" />
                Connexion
              </Link>
            )}
          </nav>
        </div>
      )}
    </header>
  );
};
