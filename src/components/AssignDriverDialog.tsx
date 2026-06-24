import { Phone, Truck } from 'lucide-react';
import { Order, DeliveryDriver } from '@/types';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';

interface AssignDriverDialogProps {
  order: Order | null;
  drivers: DeliveryDriver[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAssign: (driver: DeliveryDriver) => void;
}

export const AssignDriverDialog = ({
  order,
  drivers,
  open,
  onOpenChange,
  onAssign,
}: AssignDriverDialogProps) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>La commande est prête !</DialogTitle>
          <DialogDescription>
            {order
              ? `Sélectionnez le livreur pour la commande #${order.orderNumber} — ${order.customer?.name || 'Client'}`
              : ''}
          </DialogDescription>
        </DialogHeader>

        {drivers.length === 0 ? (
          <div className="text-center py-8">
            <Truck className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">
              Aucun livreur enregistré. Ajoutez-en depuis le dashboard.
            </p>
          </div>
        ) : (
          <div className="space-y-2 max-h-[60vh] overflow-y-auto">
            {drivers.map((driver) => (
              <button
                key={driver._id}
                onClick={() => onAssign(driver)}
                className="w-full flex items-center justify-between gap-3 p-3 rounded-xl border border-border bg-card hover:bg-muted transition-colors text-left"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-10 w-10 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold shrink-0">
                    {driver.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-foreground truncate">{driver.name}</p>
                    <p className="text-xs text-muted-foreground flex items-center gap-1">
                      <Phone className="h-3 w-3" />
                      {driver.phone}
                    </p>
                  </div>
                </div>
                <Truck className="h-5 w-5 text-primary shrink-0" />
              </button>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
