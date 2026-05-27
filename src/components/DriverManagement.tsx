import { useState, useEffect } from 'react';
import { UserPlus, Loader2, Phone, Calendar, Trash2, AlertCircle, Edit } from 'lucide-react';
import { DeliveryDriver } from '@/types';
import { deliveryService } from '@/api';
import { toast } from '@/hooks/use-toast';
import { PhoneInput } from '@/components/ui/PhoneInput';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const getLocalTogoPhone = (phone: string) => {
  const digitsOnly = phone.replace(/\D/g, '');

  if (digitsOnly.startsWith('00228') && digitsOnly.length >= 13) {
    return digitsOnly.slice(5, 13);
  }

  if (digitsOnly.startsWith('228') && digitsOnly.length >= 11) {
    return digitsOnly.slice(3, 11);
  }

  if (digitsOnly.length > 8) {
    return digitsOnly.slice(-8);
  }

  return digitsOnly.slice(0, 8);
};

const formatTogoPhoneDisplay = (phone: string) => {
  const localPhone = getLocalTogoPhone(phone);
  const formattedGroups = localPhone.match(/.{1,2}/g) || [];
  return `+228 ${formattedGroups.join(' ')}`.trim();
};

const toTogoPhoneHref = (phone: string) => {
  const localPhone = getLocalTogoPhone(phone);
  return `+228${localPhone}`;
};

const DriverManagement = () => {
  const [drivers, setDrivers] = useState<DeliveryDriver[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [driverToDelete, setDriverToDelete] = useState<DeliveryDriver | null>(null);
  const [driverToEdit, setDriverToEdit] = useState<DeliveryDriver | null>(null);

  // Formulaire création
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    password: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Formulaire édition
  const [editFormData, setEditFormData] = useState({
    name: '',
    phone: '',
    password: '',
  });
  const [editErrors, setEditErrors] = useState<Record<string, string>>({});

  const fetchDrivers = async () => {
    try {
      const response = await deliveryService.getDeliveryDrivers();
      console.log('📋 Drivers response:', response.data);
      
      // CORRECTION: Le backend retourne "deliveryDrivers" et non "drivers"
      const driversList = response.data.data?.deliveryDrivers || [];
      console.log('✅ Liste des livreurs chargée:', driversList.length, 'livreur(s)');
      setDrivers(driversList);
    } catch (error) {
      console.error('❌ Erreur fetching drivers:', error);
      toast({
        title: 'Erreur',
        description: 'Impossible de charger la liste des livreurs',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDrivers();
  }, []);

  const validate = () => {
    const newErrors: Record<string, string> = {};

    // Validation nom
    if (!formData.name.trim() || formData.name.trim().length < 3) {
      newErrors.name = 'Le nom doit contenir au moins 3 caractères';
    }

    // Validation téléphone (exactement 8 chiffres)
    if (formData.phone.length !== 8) {
      newErrors.phone = 'Le numéro doit contenir exactement 8 chiffres';
    }

    if (!/^\d{8}$/.test(formData.phone)) {
      newErrors.phone = 'Le numéro doit contenir uniquement des chiffres';
    }

    // Validation mot de passe
    if (formData.password.length < 6) {
      newErrors.password = 'Le mot de passe doit contenir au moins 6 caractères';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validate()) {
      return;
    }

    setIsCreating(true);
    try {
      const response = await deliveryService.createDeliveryDriver(formData);
      console.log('✅ Driver created:', response.data);
      
      // Gérer différentes structures de réponse possibles
      const newDriver = response.data.data?.driver || response.data.driver || response.data;
      
      if (newDriver && newDriver._id) {
        setDrivers((prev) => [...prev, newDriver]);
        
        toast({
          title: '✅ Livreur créé',
          description: `${formData.name} a été ajouté avec succès`,
        });

        setFormData({ name: '', phone: '', password: '' });
        setErrors({});
        setIsDialogOpen(false);
      } else {
        // Si la structure est inattendue, recharger la liste complète
        console.warn('⚠️ Structure de réponse inattendue, rechargement de la liste...');
        await fetchDrivers();
        toast({
          title: '✅ Livreur créé',
          description: `${formData.name} a été ajouté avec succès`,
        });
        setFormData({ name: '', phone: '', password: '' });
        setErrors({});
        setIsDialogOpen(false);
      }
    } catch (error) {
      console.error('❌ Error creating driver:', error);
      const message = error instanceof Error && 'response' in error
        ? (error as { response?: { data?: { message?: string } } }).response?.data?.message
        : 'Impossible de créer le livreur';
      toast({
        title: 'Erreur',
        description: message,
        variant: 'destructive',
      });
    } finally {
      setIsCreating(false);
    }
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  };

  const handleEdit = (driver: DeliveryDriver) => {
    setDriverToEdit(driver);
    setEditFormData({
      name: driver.name,
      phone: getLocalTogoPhone(driver.phone),
      password: '', // Laisser vide, sera mis à jour seulement si rempli
    });
    setEditErrors({});
    setIsEditDialogOpen(true);
  };

  const validateEdit = () => {
    const newErrors: Record<string, string> = {};

    if (editFormData.name.trim().length < 3) {
      newErrors.name = 'Le nom doit contenir au moins 3 caractères';
    }

    if (editFormData.phone.length !== 8 || !/^\d{8}$/.test(editFormData.phone)) {
      newErrors.phone = 'Le numéro doit contenir exactement 8 chiffres';
    }

    if (editFormData.password && editFormData.password.length < 6) {
      newErrors.password = 'Le mot de passe doit contenir au moins 6 caractères';
    }

    setEditErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleUpdateDriver = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateEdit() || !driverToEdit) return;

    setIsCreating(true);
    try {
      const updateData: { name: string; phone: string; password?: string } = {
        name: editFormData.name,
        phone: editFormData.phone,
      };

      // N'envoyer le mot de passe que s'il est rempli
      if (editFormData.password) {
        updateData.password = editFormData.password;
      }

      const response = await deliveryService.updateDeliveryDriver(driverToEdit._id, updateData);
      const updatedDriver = response.data.data?.deliveryDriver || response.data.deliveryDriver || response.data;
      
      // Mettre à jour localement avec la réponse normalisée du backend si disponible
      if (updatedDriver?._id) {
        setDrivers(prev => prev.map(d => (d._id === driverToEdit._id ? { ...d, ...updatedDriver } : d)));
      } else {
        setDrivers(prev => prev.map(d => 
          d._id === driverToEdit._id 
            ? { ...d, name: editFormData.name, phone: `+228${editFormData.phone}` }
            : d
        ));
      }

      toast({
        title: '✅ Livreur modifié',
        description: `${editFormData.name} a été mis à jour`,
      });

      setIsEditDialogOpen(false);
      setDriverToEdit(null);
    } catch (error) {
      const message = error instanceof Error && 'response' in error
        ? (error as { response?: { data?: { message?: string } } }).response?.data?.message
        : 'Impossible de modifier le livreur';
      toast({
        title: 'Erreur',
        description: message,
        variant: 'destructive',
      });
    } finally {
      setIsCreating(false);
    }
  };

  const handleDeleteDriver = async () => {
    if (!driverToDelete) return;

    setIsDeleting(true);
    try {
      await deliveryService.deleteDeliveryDriver(driverToDelete._id);
      
      setDrivers(prev => prev.filter(d => d._id !== driverToDelete._id));

      toast({
        title: '✅ Livreur supprimé',
        description: `${driverToDelete.name} a été supprimé`,
      });

      setDriverToDelete(null);
    } catch (error) {
      const message = error instanceof Error && 'response' in error
        ? (error as { response?: { data?: { message?: string } } }).response?.data?.message
        : 'Impossible de supprimer le livreur';
      toast({
        title: 'Erreur',
        description: message,
        variant: 'destructive',
      });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Livreurs</h2>
          <p className="text-sm text-muted-foreground">
            {drivers.length} livreur{drivers.length > 1 ? 's' : ''} enregistré{drivers.length > 1 ? 's' : ''}
          </p>
        </div>

        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <button className="px-4 py-2 bg-primary text-primary-foreground rounded-xl font-medium hover:bg-primary/90 transition-colors flex items-center gap-2">
              <UserPlus className="h-4 w-4" />
              Nouveau livreur
            </button>
          </DialogTrigger>
          <DialogContent>
            <form onSubmit={handleSubmit}>
              <DialogHeader>
                <DialogTitle>Créer un compte livreur</DialogTitle>
                <DialogDescription>
                  Créez un nouveau compte pour un livreur. Il pourra se connecter avec son téléphone et son mot de passe.
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Nom complet *</Label>
                  <Input
                    id="name"
                    type="text"
                    placeholder="Ex: Jean Dupont"
                    value={formData.name}
                    onChange={(e) => {
                      setFormData((prev) => ({ ...prev, name: e.target.value }));
                      if (errors.name) setErrors((prev) => ({ ...prev, name: '' }));
                    }}
                    className={errors.name ? 'border-destructive' : ''}
                  />
                  {errors.name && (
                    <div className="flex items-center gap-1.5 text-sm text-destructive">
                      <AlertCircle className="h-4 w-4" />
                      <span>{errors.name}</span>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="phone">Numéro de téléphone *</Label>
                  <PhoneInput
                    value={formData.phone}
                    onChange={(value) => {
                      setFormData((prev) => ({ ...prev, phone: value }));
                      if (errors.phone) setErrors((prev) => ({ ...prev, phone: '' }));
                    }}
                    error={errors.phone}
                  />
                  {errors.phone && (
                    <div className="flex items-center gap-1.5 text-sm text-destructive">
                      <AlertCircle className="h-4 w-4" />
                      <span>{errors.phone}</span>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password">Mot de passe *</Label>
                  <Input
                    id="password"
                    type="password"
                    placeholder="Minimum 6 caractères"
                    value={formData.password}
                    onChange={(e) => {
                      setFormData((prev) => ({ ...prev, password: e.target.value }));
                      if (errors.password) setErrors((prev) => ({ ...prev, password: '' }));
                    }}
                    className={errors.password ? 'border-destructive' : ''}
                  />
                  {errors.password && (
                    <div className="flex items-center gap-1.5 text-sm text-destructive">
                      <AlertCircle className="h-4 w-4" />
                      <span>{errors.password}</span>
                    </div>
                  )}
                </div>
              </div>

              <DialogFooter>
                <button
                  type="button"
                  onClick={() => setIsDialogOpen(false)}
                  className="px-4 py-2 border border-border rounded-lg hover:bg-muted transition-colors"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={isCreating}
                  className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  {isCreating ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Création...
                    </>
                  ) : (
                    'Créer'
                  )}
                </button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Liste */}
      {isLoading ? (
        <div className="text-center py-16">
          <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary mb-4" />
          <p className="text-muted-foreground">Chargement des livreurs...</p>
        </div>
      ) : drivers.length === 0 ? (
        <div className="text-center py-16 border-2 border-dashed border-border rounded-xl">
          <UserPlus className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-xl font-bold text-foreground mb-2">Aucun livreur</h3>
          <p className="text-muted-foreground mb-6">
            Créez un compte pour votre premier livreur
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {drivers.filter(driver => driver && driver._id).map((driver) => (
            <div key={driver._id} className="bg-card border border-border rounded-xl p-4 space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-bold text-foreground">{driver.name}</h3>
                  <p className="text-xs text-muted-foreground capitalize">
                    {driver.role === 'delivery-driver' ? 'Livreur' : driver.role}
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm">
                  <Phone className="h-4 w-4 text-muted-foreground" />
                  <a href={`tel:${toTogoPhoneHref(driver.phone)}`} className="text-foreground hover:text-primary">
                    {formatTogoPhoneDisplay(driver.phone)}
                  </a>
                </div>

                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Calendar className="h-4 w-4" />
                  Créé le {formatDate(driver.createdAt)}
                </div>
              </div>

              <div className="flex gap-2 pt-2 border-t border-border">
                <button
                  onClick={() => handleEdit(driver)}
                  className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-muted hover:bg-muted/80 rounded-lg text-sm font-medium transition-colors"
                >
                  <Edit className="h-4 w-4" />
                  Modifier
                </button>
                <button
                  onClick={() => setDriverToDelete(driver)}
                  className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-destructive/10 hover:bg-destructive/20 text-destructive rounded-lg text-sm font-medium transition-colors"
                >
                  <Trash2 className="h-4 w-4" />
                  Supprimer
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Dialog Modification */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent>
          <form onSubmit={handleUpdateDriver}>
            <DialogHeader>
              <DialogTitle>Modifier le livreur</DialogTitle>
              <DialogDescription>
                Modifiez les informations du livreur. Laissez le mot de passe vide pour ne pas le changer.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="edit-name">Nom complet *</Label>
                <Input
                  id="edit-name"
                  type="text"
                  value={editFormData.name}
                  onChange={(e) => {
                    setEditFormData((prev) => ({ ...prev, name: e.target.value }));
                    if (editErrors.name) setEditErrors((prev) => ({ ...prev, name: '' }));
                  }}
                  className={editErrors.name ? 'border-destructive' : ''}
                />
                {editErrors.name && (
                  <div className="flex items-center gap-1.5 text-sm text-destructive">
                    <AlertCircle className="h-4 w-4" />
                    <span>{editErrors.name}</span>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-phone">Numéro de téléphone *</Label>
                <PhoneInput
                  value={editFormData.phone}
                  onChange={(value) => {
                    setEditFormData((prev) => ({ ...prev, phone: value }));
                    if (editErrors.phone) setEditErrors((prev) => ({ ...prev, phone: '' }));
                  }}
                  error={editErrors.phone}
                />
                {editErrors.phone && (
                  <div className="flex items-center gap-1.5 text-sm text-destructive">
                    <AlertCircle className="h-4 w-4" />
                    <span>{editErrors.phone}</span>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-password">Nouveau mot de passe (optionnel)</Label>
                <Input
                  id="edit-password"
                  type="password"
                  placeholder="Laisser vide pour ne pas changer"
                  value={editFormData.password}
                  onChange={(e) => {
                    setEditFormData((prev) => ({ ...prev, password: e.target.value }));
                    if (editErrors.password) setEditErrors((prev) => ({ ...prev, password: '' }));
                  }}
                  className={editErrors.password ? 'border-destructive' : ''}
                />
                {editErrors.password && (
                  <div className="flex items-center gap-1.5 text-sm text-destructive">
                    <AlertCircle className="h-4 w-4" />
                    <span>{editErrors.password}</span>
                  </div>
                )}
              </div>
            </div>

            <DialogFooter>
              <button
                type="button"
                onClick={() => setIsEditDialogOpen(false)}
                className="px-4 py-2 border border-border rounded-lg hover:bg-muted transition-colors"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={isCreating}
                className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {isCreating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Enregistrement...
                  </>
                ) : (
                  'Enregistrer'
                )}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* AlertDialog Suppression */}
      <AlertDialog open={!!driverToDelete} onOpenChange={(open) => !open && setDriverToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer ce livreur ?</AlertDialogTitle>
            <AlertDialogDescription>
              Êtes-vous sûr de vouloir supprimer <strong>{driverToDelete?.name}</strong> ? Cette action est irréversible.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Annuler</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteDriver}
              disabled={isDeleting}
              className="bg-destructive hover:bg-destructive/90"
            >
              {isDeleting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Suppression...
                </>
              ) : (
                'Supprimer'
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default DriverManagement;
