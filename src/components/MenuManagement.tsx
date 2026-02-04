import { useState } from 'react';
import { Plus, Pencil, Trash2, X, Loader2, Image as ImageIcon } from 'lucide-react';
import { MenuItem } from '@/types';
import { menuService } from '@/api';
import { toast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

interface MenuManagementProps {
  onRefresh?: () => void;
}

const categories = [
  { value: 'plat', label: 'Plat' },
  { value: 'grillade', label: 'Grillade' },
  { value: 'accompagnement', label: 'Accompagnement' },
  { value: 'pack', label: 'Pack' },
  { value: 'boisson', label: 'Boisson' },
  { value: 'dessert', label: 'Dessert' },
];

export const MenuManagement = ({ onRefresh }: MenuManagementProps) => {
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    category: 'plat',
    preparationTime: '',
    image: null as File | null,
  });

  // Fetch menu items
  const fetchMenuItems = async () => {
    setIsLoading(true);
    try {
      const response = await menuService.getMenu();
      setMenuItems(response.data.menuItems || []);
    } catch (error) {
      console.error('Error fetching menu:', error);
      toast({
        title: 'Erreur',
        description: 'Impossible de charger le menu',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Load menu on mount
  useState(() => {
    fetchMenuItems();
  });

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setFormData({ ...formData, image: file });
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const data = {
        name: formData.name,
        description: formData.description,
        price: parseInt(formData.price),
        category: formData.category,
        preparationTime: formData.preparationTime ? parseInt(formData.preparationTime) : undefined,
        image: formData.image,
      };

      if (editingItem) {
        await menuService.updateMenuItem(editingItem._id, data);
        toast({ title: 'Plat modifié avec succès' });
      } else {
        await menuService.createMenuItem(data);
        toast({ title: 'Plat ajouté avec succès' });
      }

      setShowForm(false);
      resetForm();
      fetchMenuItems();
      onRefresh?.();
    } catch (error) {
      console.error('Error saving menu item:', error);
      toast({
        title: 'Erreur',
        description: 'Impossible de sauvegarder le plat',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleEdit = (item: MenuItem) => {
    setEditingItem(item);
    setFormData({
      name: item.name,
      description: item.description,
      price: item.price.toString(),
      category: item.category,
      preparationTime: item.preparationTime?.toString() || '',
      image: null,
    });
    setImagePreview(item.imageUrl || null);
    setShowForm(true);
  };

  const handleDelete = async (itemId: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce plat ?')) return;

    try {
      await menuService.deleteMenuItem(itemId);
      toast({ title: 'Plat supprimé' });
      fetchMenuItems();
      onRefresh?.();
    } catch (error) {
      toast({
        title: 'Erreur',
        description: 'Impossible de supprimer le plat',
        variant: 'destructive',
      });
    }
  };

  const handleToggleAvailability = async (itemId: string) => {
    try {
      await menuService.toggleAvailability(itemId);
      toast({ title: 'Disponibilité mise à jour' });
      fetchMenuItems();
      onRefresh?.();
    } catch (error) {
      toast({
        title: 'Erreur',
        description: 'Impossible de modifier la disponibilité',
        variant: 'destructive',
      });
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      price: '',
      category: 'plat',
      preparationTime: '',
      image: null,
    });
    setImagePreview(null);
    setEditingItem(null);
  };

  const handleCancel = () => {
    setShowForm(false);
    resetForm();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Gestion du Menu</h2>
          <p className="text-sm text-muted-foreground">{menuItems.length} plat(s)</p>
        </div>
        {!showForm && (
          <button
            onClick={() => setShowForm(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground rounded-xl font-semibold hover:bg-primary/90 transition-colors"
          >
            <Plus className="h-5 w-5" />
            Ajouter un plat
          </button>
        )}
      </div>

      {/* Form */}
      {showForm && (
        <div className="card-elevated p-6 animate-fade-in">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-bold text-lg">
              {editingItem ? 'Modifier le plat' : 'Nouveau plat'}
            </h3>
            <button
              onClick={handleCancel}
              className="p-2 hover:bg-muted rounded-lg transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Image */}
            <div>
              <label className="block text-sm font-medium mb-2">Image</label>
              <div className="flex items-center gap-4">
                {imagePreview ? (
                  <img
                    src={imagePreview}
                    alt="Preview"
                    className="w-32 h-32 object-cover rounded-xl"
                  />
                ) : (
                  <div className="w-32 h-32 bg-muted rounded-xl flex items-center justify-center">
                    <ImageIcon className="h-8 w-8 text-muted-foreground" />
                  </div>
                )}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  className="flex-1 px-4 py-2 bg-muted rounded-xl"
                />
              </div>
            </div>

            {/* Name */}
            <div>
              <label className="block text-sm font-medium mb-2">Nom du plat *</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
                className="w-full px-4 py-3 bg-muted rounded-xl border-2 border-transparent outline-none focus:border-primary focus:bg-background transition-all"
              />
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-medium mb-2">Description *</label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                required
                rows={3}
                className="w-full px-4 py-3 bg-muted rounded-xl border-2 border-transparent outline-none focus:border-primary focus:bg-background transition-all resize-none"
              />
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              {/* Price */}
              <div>
                <label className="block text-sm font-medium mb-2">Prix (FCFA) *</label>
                <input
                  type="number"
                  value={formData.price}
                  onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                  required
                  min="0"
                  className="w-full px-4 py-3 bg-muted rounded-xl border-2 border-transparent outline-none focus:border-primary focus:bg-background transition-all"
                />
              </div>

              {/* Category */}
              <div>
                <label className="block text-sm font-medium mb-2">Catégorie *</label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="w-full px-4 py-3 bg-muted rounded-xl border-2 border-transparent outline-none focus:border-primary focus:bg-background transition-all"
                >
                  {categories.map((cat) => (
                    <option key={cat.value} value={cat.value}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Preparation Time */}
              <div>
                <label className="block text-sm font-medium mb-2">
                  Temps de préparation (min)
                </label>
                <input
                  type="number"
                  value={formData.preparationTime}
                  onChange={(e) =>
                    setFormData({ ...formData, preparationTime: e.target.value })
                  }
                  min="0"
                  className="w-full px-4 py-3 bg-muted rounded-xl border-2 border-transparent outline-none focus:border-primary focus:bg-background transition-all"
                />
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-3 pt-4">
              <button
                type="submit"
                disabled={isLoading}
                className="flex-1 py-3 bg-primary text-primary-foreground rounded-xl font-semibold hover:bg-primary/90 transition-colors disabled:opacity-50"
              >
                {isLoading ? (
                  <Loader2 className="h-5 w-5 animate-spin mx-auto" />
                ) : editingItem ? (
                  'Modifier'
                ) : (
                  'Ajouter'
                )}
              </button>
              <button
                type="button"
                onClick={handleCancel}
                className="px-6 py-3 bg-muted hover:bg-muted/80 rounded-xl font-semibold transition-colors"
              >
                Annuler
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Menu Items Grid */}
      {isLoading && !showForm ? (
        <div className="text-center py-12">
          <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
        </div>
      ) : menuItems.length === 0 ? (
        <div className="text-center py-12">
          <div className="text-5xl mb-4">🍽️</div>
          <p className="text-muted-foreground">Aucun plat dans le menu</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {menuItems.map((item) => (
            <div
              key={item._id}
              className={cn(
                'card-elevated overflow-hidden',
                !item.isAvailable && 'opacity-60'
              )}
            >
              {/* Image */}
              <div className="relative h-48 bg-muted">
                {item.imageUrl ? (
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-5xl">
                    🍽️
                  </div>
                )}
                {!item.isAvailable && (
                  <div className="absolute inset-0 bg-background/80 flex items-center justify-center">
                    <span className="px-4 py-2 bg-muted rounded-full text-sm font-medium">
                      Indisponible
                    </span>
                  </div>
                )}
              </div>

              {/* Content */}
              <div className="p-4 space-y-3">
                <div>
                  <span className="text-xs font-medium text-muted-foreground uppercase">
                    {item.category}
                  </span>
                  <h3 className="font-bold text-lg line-clamp-1">{item.name}</h3>
                  <p className="text-sm text-muted-foreground line-clamp-2">
                    {item.description}
                  </p>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-xl font-bold text-primary">
                    {item.price.toLocaleString()} FCFA
                  </span>
                  {item.preparationTime && (
                    <span className="text-xs text-muted-foreground">
                      {item.preparationTime} min
                    </span>
                  )}
                </div>

                {/* Actions */}
                <div className="flex gap-2 pt-2">
                  <button
                    onClick={() => handleToggleAvailability(item._id)}
                    className={cn(
                      'flex-1 py-2 rounded-lg font-medium text-sm transition-colors',
                      item.isAvailable
                        ? 'bg-success/10 text-success hover:bg-success/20'
                        : 'bg-muted hover:bg-muted/80'
                    )}
                  >
                    {item.isAvailable ? 'Disponible' : 'Indisponible'}
                  </button>
                  <button
                    onClick={() => handleEdit(item)}
                    className="p-2 bg-muted hover:bg-muted/80 rounded-lg transition-colors"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(item._id)}
                    className="p-2 bg-destructive/10 text-destructive hover:bg-destructive/20 rounded-lg transition-colors"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
