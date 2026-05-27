import { Navigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';
import { ReactNode } from 'react';

interface ProtectedRouteProps {
  children: ReactNode;
  requireRole?: 'client' | 'restaurant' | 'admin' | 'delivery-driver';
}

/**
 * ProtectedRoute - Composant pour protéger les routes selon l'authentification et le rôle
 * 
 * @param children - Composant à rendre si l'accès est autorisé
 * @param requireRole - Rôle requis pour accéder à la route (optionnel)
 */
export const ProtectedRoute = ({ children, requireRole }: ProtectedRouteProps) => {
  const { isAuthenticated, user } = useAuthStore();

  // Si pas authentifié, rediriger vers login
  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  // Si un rôle spécifique est requis, vérifier STRICTEMENT
  if (requireRole) {
    // Si le rôle ne correspond pas, rediriger
    if (user.role !== requireRole) {
      // Rediriger selon le rôle de l'utilisateur
      if (user.role === 'client') {
        return <Navigate to="/menu" replace />;
      } else if (user.role === 'delivery-driver') {
        return <Navigate to="/delivery-dashboard" replace />;
      } else if (user.role === 'admin') {
        return <Navigate to="/admin" replace />;
      } else if (user.role === 'restaurant') {
        return <Navigate to="/dashboard" replace />;
      }
    }
  }

  return <>{children}</>;
};
