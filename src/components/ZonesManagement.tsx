import { useState, useEffect } from 'react';
import { Plus, Pencil, Trash2, X, Loader2, MapPin } from 'lucide-react';
import { zonesService } from '@/api';
import { toast } from '@/hooks/use-toast';

interface Zone {
  _id: string;
  name: string;
  deliveryFee: number;
  isActive: boolean;
}

export const ZonesManagement = () => {
  const [zones, setZones] = useState<Zone[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingZone, setEditingZone] = useState<Zone | null>(null);

  const [formData, setFormData] = useState({
    name: '',
    deliveryFee: '',
    isActive: true,
  });

  const fetchZones = async () => {
    setIsLoading(true);
    try {
      const response = await zonesService.getZones();
      setZones(response.data.zones || []);
    } catch (error) {
      console.error('Error fetching zones:', error);
      toast({
        title: 'Erreur',
        description: 'Impossible de charger les zones',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchZones();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const data = {
        name: formData.name,
        deliveryFee: parseInt(formData.deliveryFee),
        isActive: formData.isActive,
      };

      if (editingZone) {
        await zonesService.updateZone(editingZone._id, data);
        toast({ title: 'Zone modifiée' });
      } else {
        await zonesService.createZone(data);
        toast({ title: 'Zone créée' });
      }

      setShowForm(false);
      resetForm();
      fetchZones();
    } catch (error) {
      toast({
        title: 'Erreur',
        description: 'Impossible de sauvegarder la zone',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleEdit = (zone: Zone) => {
    setEditingZone(zone);
    setFormData({
      name: zone.name,
      deliveryFee: zone.deliveryFee.toString(),
      isActive: zone.isActive,
    });
    setShowForm(true);
  };

  const handleDelete = async (zoneId: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cette zone ?')) return;

    try {
      await zonesService.deleteZone(zoneId);
      toast({ title: 'Zone supprimée' });
      fetchZones();
    } catch (error) {
      toast({
        title: 'Erreur',
        description: 'Impossible de supprimer la zone',
        variant: 'destructive',
      });
    }
  };

  const resetForm = () => {
    setFormData({ name: '', deliveryFee: '', isActive: true });
    setEditingZone(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Zones de livraison</h2>
          <p className="text-sm text-muted-foreground">{zones.length} zone(s)</p>
        </div>
        {!showForm && (
          <button
            onClick={() => setShowForm(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground rounded-xl font-semibold hover:bg-primary/90"
          >
            <Plus className="h-5 w-5" />
            Ajouter une zone
          </button>
        )}
      </div>

      {showForm && (
        <div className="card-elevated p-6 animate-fade-in">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-bold text-lg">
              {editingZone ? 'Modifier la zone' : 'Nouvelle zone'}
            </h3>
            <button
              onClick={() => {
                setShowForm(false);
                resetForm();
              }}
              className="p-2 hover:bg-muted rounded-lg"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">Nom de la zone *</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Ex: Hédzranawoé"
                required
                className="w-full px-4 py-3 bg-muted rounded-xl border-2 border-transparent outline-none focus:border-primary focus:bg-background"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Frais de livraison (FCFA) *
              </label>
              <input
                type="number"
                value={formData.deliveryFee}
                onChange={(e) => setFormData({ ...formData, deliveryFee: e.target.value })}
                required
                min="0"
                className="w-full px-4 py-3 bg-muted rounded-xl border-2 border-transparent outline-none focus:border-primary focus:bg-background"
              />
            </div>

            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                id="isActive"
                checked={formData.isActive}
                onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                className="w-5 h-5"
              />
              <label htmlFor="isActive" className="text-sm font-medium">
                Zone active
              </label>
            </div>

            <div className="flex gap-3 pt-4">
              <button
                type="submit"
                disabled={isLoading}
                className="flex-1 py-3 bg-primary text-primary-foreground rounded-xl font-semibold hover:bg-primary/90 disabled:opacity-50"
              >
                {isLoading ? (
                  <Loader2 className="h-5 w-5 animate-spin mx-auto" />
                ) : editingZone ? (
                  'Modifier'
                ) : (
                  'Créer'
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  resetForm();
                }}
                className="px-6 py-3 bg-muted hover:bg-muted/80 rounded-xl font-semibold"
              >
                Annuler
              </button>
            </div>
          </form>
        </div>
      )}

      {isLoading && !showForm ? (
        <div className="text-center py-12">
          <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
        </div>
      ) : zones.length === 0 ? (
        <div className="text-center py-12">
          <div className="text-5xl mb-4">📍</div>
          <p className="text-muted-foreground">Aucune zone configurée</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {zones.map((zone) => (
            <div key={zone._id} className="card-elevated p-4">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-2">
                  <MapPin className="h-5 w-5 text-primary" />
                  <h3 className="font-bold text-lg">{zone.name}</h3>
                </div>
                {zone.isActive ? (
                  <span className="px-2 py-1 bg-success/10 text-success text-xs font-medium rounded-full">
                    Active
                  </span>
                ) : (
                  <span className="px-2 py-1 bg-muted text-muted-foreground text-xs font-medium rounded-full">
                    Inactive
                  </span>
                )}
              </div>

              <div className="mb-4">
                <p className="text-2xl font-bold text-primary">
                  {zone.deliveryFee.toLocaleString()} FCFA
                </p>
                <p className="text-sm text-muted-foreground">Frais de livraison</p>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => handleEdit(zone)}
                  className="flex-1 py-2 bg-muted hover:bg-muted/80 rounded-lg font-medium text-sm flex items-center justify-center gap-2"
                >
                  <Pencil className="h-4 w-4" />
                  Modifier
                </button>
                <button
                  onClick={() => handleDelete(zone._id)}
                  className="p-2 bg-destructive/10 text-destructive hover:bg-destructive/20 rounded-lg"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
