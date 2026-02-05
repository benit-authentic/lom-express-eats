import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ArrowLeft, Loader2 } from 'lucide-react';
import { PhoneInput } from '@/components/ui/PhoneInput';
import { useAuthStore } from '@/stores/authStore';
import { toast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import logoCheft from '@/assets/logo-cheft.png';
import { authService } from '@/api';

type AuthMode = 'login' | 'register';

const Login = () => {
  const navigate = useNavigate();
  const { login: storeLogin } = useAuthStore();
  
  const [mode, setMode] = useState<AuthMode>('login');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const newErrors: Record<string, string> = {};
    
    if (phone.length !== 8) {
      newErrors.phone = 'Le numéro doit contenir 8 chiffres';
    }
    
    if (password.length < 6) {
      newErrors.password = 'Le mot de passe doit contenir au moins 6 caractères';
    }
    
    if (mode === 'register' && !name.trim()) {
      newErrors.name = 'Le nom est obligatoire';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validate()) return;
    
    setIsLoading(true);
    
    try {
      let result;
      
      if (mode === 'register') {
        // Register new user
        result = await authService.register({
          name,
          phone,
          password,
        });
      } else {
        // Login existing user
        result = await authService.login({
          phone,
          password,
        });
      }
      
      // Save token and user to store
      // Le token peut être soit dans result.token (register) soit dans result.data (login)
      const token = result.token || result.data?.token;
      const user = result.data.user;
      
      storeLogin(user, token);
      localStorage.setItem('token', token);
      
      toast({
        title: mode === 'login' ? 'Connexion réussie' : 'Inscription réussie',
        description: `Bienvenue ${user.name} !`,
      });
      
      // Redirect based on role
      if (user.role === 'restaurant' || user.role === 'admin') {
        navigate('/dashboard');
      } else if (user.role === 'delivery-driver') {
        navigate('/delivery-dashboard');
      } else {
        // Client : rediriger vers le menu
        navigate('/menu');
      }
    } catch (error) {
      console.error('Auth error:', error);
      const errorMessage = error instanceof Error && 'response' in error 
        ? (error as { response?: { data?: { message?: string } } }).response?.data?.message 
        : 'Une erreur est survenue. Veuillez réessayer.';
      
      toast({
        title: 'Erreur',
        description: errorMessage,
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="p-4">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-5 w-5" />
          <span>Retour</span>
        </Link>
      </header>

      {/* Main */}
      <main className="flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-md space-y-8 animate-fade-up">
          {/* Logo */}
          <div className="text-center">
            <div className="flex justify-center mb-4">
              <img 
                src={logoCheft} 
                alt="Logo Lomé Food Express" 
                className="h-16 w-auto object-contain"
              />
            </div>
            <h1 className="text-2xl font-bold text-foreground">
              {mode === 'login' ? 'Bon retour !' : 'Créer un compte'}
            </h1>
            <p className="text-muted-foreground mt-2">
              {mode === 'login'
                ? 'Connectez-vous pour commander'
                : 'Inscrivez-vous pour commencer'}
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Name (register only) */}
            {mode === 'register' && (
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">
                  Nom complet
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={cn(
                    "w-full px-4 py-3 bg-muted rounded-xl border-2 border-transparent outline-none transition-all",
                    "focus:border-primary focus:bg-background",
                    errors.name && "border-destructive"
                  )}
                  placeholder="Ex: Jean Dupont"
                />
                {errors.name && (
                  <p className="text-sm text-destructive">{errors.name}</p>
                )}
              </div>
            )}

            {/* Phone */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">
                Numéro de téléphone
              </label>
              <PhoneInput
                value={phone}
                onChange={setPhone}
                error={errors.phone}
              />
            </div>

            {/* Password */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">
                Mot de passe
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={cn(
                    "w-full px-4 py-3 bg-muted rounded-xl border-2 border-transparent outline-none transition-all pr-12",
                    "focus:border-primary focus:bg-background",
                    errors.password && "border-destructive"
                  )}
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-foreground transition-colors"
                >
                  {showPassword ? (
                    <EyeOff className="h-5 w-5" />
                  ) : (
                    <Eye className="h-5 w-5" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p className="text-sm text-destructive">{errors.password}</p>
              )}
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={isLoading}
              className={cn(
                "w-full py-4 bg-primary text-primary-foreground rounded-xl font-semibold transition-all",
                "hover:bg-primary/90 active:scale-[0.98]",
                "disabled:opacity-70 disabled:cursor-not-allowed"
              )}
            >
              {isLoading ? (
                <Loader2 className="h-5 w-5 animate-spin mx-auto" />
              ) : mode === 'login' ? (
                'Se connecter'
              ) : (
                "S'inscrire"
              )}
            </button>
          </form>

          {/* Toggle mode */}
          <div className="text-center">
            <p className="text-muted-foreground">
              {mode === 'login' ? (
                <>
                  Pas encore de compte ?{' '}
                  <button
                    type="button"
                    onClick={() => setMode('register')}
                    className="text-primary font-semibold hover:underline"
                  >
                    Inscrivez-vous
                  </button>
                </>
              ) : (
                <>
                  Déjà un compte ?{' '}
                  <button
                    type="button"
                    onClick={() => setMode('login')}
                    className="text-primary font-semibold hover:underline"
                  >
                    Connectez-vous
                  </button>
                </>
              )}
            </p>
          </div>

          {/* Demo credentials */}
          <div className="p-4 bg-muted rounded-xl text-center text-sm">
            <p className="text-muted-foreground mb-2">Compte démo restaurant :</p>
            <p className="font-mono text-foreground">📱 90 00 00 01 | 🔑 demo123</p>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Login;
