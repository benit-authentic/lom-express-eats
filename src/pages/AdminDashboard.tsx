import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  ArrowLeft,
  Lock,
  User,
  Phone,
  Mail,
  Save,
  AlertCircle,
  Loader2,
  Plus,
} from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { useAuthStore } from '@/stores/authStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import api from '@/api/axios';

interface RestaurantData {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: string;
}

const AdminDashboard = () => {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [activeTab, setActiveTab] = useState<'manage' | 'reset-password' | 'create'>('manage');
  const [loading, setLoading] = useState(false);
  const [restaurant, setRestaurant] = useState<RestaurantData | null>(null);

  // Formulaires
  const [editForm, setEditForm] = useState({ name: '', email: '', phone: '' });
  const [resetPasswordForm, setResetPasswordForm] = useState({ userId: '', newPassword: '' });
  const [createRestaurantForm, setCreateRestaurantForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
  });

  // Récupérer les infos du restaurant au chargement
  useEffect(() => {
    fetchRestaurantInfo();
  }, []);

  const fetchRestaurantInfo = async () => {
    try {
      setLoading(true);
      console.log('🔄 Appel API: GET /restaurant...');
      const response = await api.get('/restaurant');
      console.log('📦 Réponse brute:', response);
      console.log('📦 response.data:', response.data);
      console.log('📦 response.data.data:', response.data.data);
      console.log('📦 response.data.data?.restaurant:', response.data.data?.restaurant);
      
      if (response.data.success && response.data.data?.restaurant) {
        console.log('✅ Restaurant trouvé et affiché:', response.data.data.restaurant);
        setRestaurant(response.data.data.restaurant);
        setEditForm({
          name: response.data.data.restaurant.name,
          email: response.data.data.restaurant.email || '',
          phone: response.data.data.restaurant.phone,
        });
      } else {
        console.warn('⚠️ Réponse reçue mais structure invalide');
        console.warn('  success:', response.data.success);
        console.warn('  restaurant:', response.data.data?.restaurant);
      }
    } catch (error: any) {
      console.error('❌ Erreur lors du fetch:', error);
      console.error('  Error message:', error.message);
      console.error('  Response status:', error.response?.status);
      console.error('  Response data:', error.response?.data);
      toast({
        title: 'Erreur',
        description: error.response?.data?.message || 'Impossible de récupérer les infos du restaurant',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateRestaurant = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      const response = await api.patch('/admin/restaurant', editForm);
      if (response.data.success) {
        toast({
          title: 'Succès',
          description: 'Compte restaurant modifié',
        });
        await fetchRestaurantInfo();
      }
    } catch (error: any) {
      toast({
        title: 'Erreur',
        description: error.response?.data?.message || 'Erreur lors de la modification',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetPasswordForm.userId || !resetPasswordForm.newPassword) {
      toast({
        title: 'Erreur',
        description: 'ID utilisateur et nouveau mot de passe requis',
        variant: 'destructive',
      });
      return;
    }

    try {
      setLoading(true);
      const response = await api.post('/admin/reset-password', resetPasswordForm);
      if (response.data.success) {
        toast({
          title: 'Succès',
          description: 'Mot de passe réinitialisé',
        });
        setResetPasswordForm({ userId: '', newPassword: '' });
      }
    } catch (error: any) {
      toast({
        title: 'Erreur',
        description: error.response?.data?.message || 'Erreur lors de la réinitialisation',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCreateRestaurant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createRestaurantForm.name || !createRestaurantForm.phone || !createRestaurantForm.password) {
      toast({
        title: 'Erreur',
        description: 'Nom, téléphone et mot de passe requis',
        variant: 'destructive',
      });
      return;
    }

    try {
      setLoading(true);
      const response = await api.post('/admin/restaurant', createRestaurantForm);
      if (response.data.success) {
        toast({
          title: 'Succès',
          description: 'Compte restaurant créé',
        });
        setCreateRestaurantForm({ name: '', email: '', phone: '', password: '' });
        await fetchRestaurantInfo();
        setActiveTab('manage');
      }
    } catch (error: any) {
      toast({
        title: 'Erreur',
        description: error.response?.data?.message || 'Erreur lors de la création',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b">
        <div className="container mx-auto px-4 py-6 flex items-center gap-4">
          <button
            onClick={() => navigate('/login')}
            className="hover:bg-accent p-2 rounded-lg transition"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <LayoutDashboard className="h-6 w-6" />
          <h1 className="text-2xl font-bold">Admin Dashboard</h1>
          <span className="ml-auto text-sm text-muted-foreground">
            {user?.name} ({user?.role})
          </span>
        </div>
      </div>

      {/* Contenu */}
      <div className="container mx-auto px-4 py-8">
        {loading && !restaurant ? (
          <div className="flex items-center justify-center h-96">
            <Loader2 className="h-8 w-8 animate-spin" />
          </div>
        ) : (
          <Tabs value={activeTab} onValueChange={(v: any) => setActiveTab(v)} className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="manage">Gérer Restaurant</TabsTrigger>
              <TabsTrigger value="reset-password">Reset Password</TabsTrigger>
              <TabsTrigger value="create">Créer Restaurant</TabsTrigger>
            </TabsList>

            {/* Tab: Gérer Restaurant */}
            <TabsContent value="manage" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Informations du Restaurant</CardTitle>
                  <CardDescription>Modifiez les informations du compte restaurant</CardDescription>
                </CardHeader>
                <CardContent>
                  {restaurant ? (
                    <form onSubmit={handleUpdateRestaurant} className="space-y-4">
                      <div className="space-y-2">
                        <label className="text-sm font-medium">Nom</label>
                        <Input
                          value={editForm.name}
                          onChange={(e) =>
                            setEditForm({ ...editForm, name: e.target.value })
                          }
                          placeholder="Nom du restaurant"
                          disabled={loading}
                        />
                      </div>

                      <div className="space-y-2">
                        <label className="text-sm font-medium">Email</label>
                        <Input
                          type="email"
                          value={editForm.email}
                          onChange={(e) =>
                            setEditForm({ ...editForm, email: e.target.value })
                          }
                          placeholder="email@example.com"
                          disabled={loading}
                        />
                      </div>

                      <div className="space-y-2">
                        <label className="text-sm font-medium">Téléphone</label>
                        <Input
                          value={editForm.phone}
                          onChange={(e) =>
                            setEditForm({ ...editForm, phone: e.target.value })
                          }
                          placeholder="+228..."
                          disabled={loading}
                        />
                      </div>

                      <Button type="submit" disabled={loading} className="w-full">
                        {loading ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Modification...
                          </>
                        ) : (
                          <>
                            <Save className="mr-2 h-4 w-4" />
                            Sauvegarder
                          </>
                        )}
                      </Button>
                    </form>
                  ) : (
                    <div className="flex items-center gap-2 text-amber-600">
                      <AlertCircle className="h-5 w-5" />
                      <p>Aucun restaurant créé</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Tab: Reset Password */}
            <TabsContent value="reset-password" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Réinitialiser le Mot de Passe</CardTitle>
                  <CardDescription>
                    Réinitialisez le mot de passe d'un utilisateur
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleResetPassword} className="space-y-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">ID Utilisateur</label>
                      <Input
                        value={resetPasswordForm.userId}
                        onChange={(e) =>
                          setResetPasswordForm({
                            ...resetPasswordForm,
                            userId: e.target.value,
                          })
                        }
                        placeholder="ID MongoDB de l'utilisateur"
                        disabled={loading}
                      />
                      <p className="text-xs text-muted-foreground">
                        Entrez l'ID MongoDB (ObjectId) de l'utilisateur
                      </p>
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-medium">Nouveau Mot de Passe</label>
                      <Input
                        type="password"
                        value={resetPasswordForm.newPassword}
                        onChange={(e) =>
                          setResetPasswordForm({
                            ...resetPasswordForm,
                            newPassword: e.target.value,
                          })
                        }
                        placeholder="Minimum 6 caractères"
                        disabled={loading}
                      />
                    </div>

                    <Button type="submit" disabled={loading} className="w-full">
                      {loading ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Réinitialisation...
                        </>
                      ) : (
                        <>
                          <Lock className="mr-2 h-4 w-4" />
                          Réinitialiser
                        </>
                      )}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Tab: Créer Restaurant */}
            <TabsContent value="create" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Créer un Compte Restaurant</CardTitle>
                  <CardDescription>Créez un nouveau compte pour le restaurant</CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleCreateRestaurant} className="space-y-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Nom</label>
                      <Input
                        value={createRestaurantForm.name}
                        onChange={(e) =>
                          setCreateRestaurantForm({
                            ...createRestaurantForm,
                            name: e.target.value,
                          })
                        }
                        placeholder="Nom du restaurant"
                        disabled={loading}
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-medium">Email (optionnel)</label>
                      <Input
                        type="email"
                        value={createRestaurantForm.email}
                        onChange={(e) =>
                          setCreateRestaurantForm({
                            ...createRestaurantForm,
                            email: e.target.value,
                          })
                        }
                        placeholder="email@example.com"
                        disabled={loading}
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-medium">Téléphone</label>
                      <Input
                        value={createRestaurantForm.phone}
                        onChange={(e) =>
                          setCreateRestaurantForm({
                            ...createRestaurantForm,
                            phone: e.target.value,
                          })
                        }
                        placeholder="+228..."
                        disabled={loading}
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-medium">Mot de Passe</label>
                      <Input
                        type="password"
                        value={createRestaurantForm.password}
                        onChange={(e) =>
                          setCreateRestaurantForm({
                            ...createRestaurantForm,
                            password: e.target.value,
                          })
                        }
                        placeholder="Minimum 6 caractères"
                        disabled={loading}
                      />
                    </div>

                    <Button type="submit" disabled={loading} className="w-full">
                      {loading ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Création...
                        </>
                      ) : (
                        <>
                          <Plus className="mr-2 h-4 w-4" />
                          Créer Compte
                        </>
                      )}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;
