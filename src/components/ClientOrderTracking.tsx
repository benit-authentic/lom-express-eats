import { useState, useEffect } from 'react';
import { MapPin, Navigation, Phone, Clock } from 'lucide-react';
import { Order, DriverLocationUpdate } from '@/types';
import { subscribeToDriverLocation, unsubscribeFromDriverLocation } from '@/socket/socket';

interface ClientOrderTrackingProps {
  order: Order;
}

const ClientOrderTracking = ({ order }: ClientOrderTrackingProps) => {
  const [driverLocation, setDriverLocation] = useState<DriverLocationUpdate | null>(null);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);

  useEffect(() => {
    if (order.status !== 'delivering') return;

    const handleDriverLocationUpdate = (data: DriverLocationUpdate) => {
      console.log('📍 Position livreur reçue:', data);
      if (data.orderId === order._id) {
        setDriverLocation(data);
        setLastUpdate(new Date());
      }
    };

    subscribeToDriverLocation(handleDriverLocationUpdate);

    return () => {
      unsubscribeFromDriverLocation(handleDriverLocationUpdate);
    };
  }, [order._id, order.status]);

  if (order.status !== 'delivering') {
    return null;
  }

  const openMapWithBothLocations = () => {
    if (!driverLocation || !order.deliveryAddress.gpsCoordinates) return;

    const { latitude: destLat, longitude: destLon } = order.deliveryAddress.gpsCoordinates;
    const { latitude: driverLat, longitude: driverLon } = driverLocation;

    // Ouvre Google Maps avec itinéraire du livreur vers la destination
    window.open(
      `https://www.google.com/maps/dir/${driverLat},${driverLon}/${destLat},${destLon}`,
      '_blank'
    );
  };

  const calculateDistance = () => {
    if (!driverLocation || !order.deliveryAddress.gpsCoordinates) return null;

    const { latitude: lat1, longitude: lon1 } = driverLocation;
    const { latitude: lat2, longitude: lon2 } = order.deliveryAddress.gpsCoordinates;

    // Formule de Haversine (distance entre 2 points GPS)
    const R = 6371; // Rayon de la Terre en km
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distance = R * c;

    return distance;
  };

  const distance = calculateDistance();

  return (
    <div className="bg-card border border-border rounded-xl p-4 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-bold text-foreground flex items-center gap-2">
          <Navigation className="h-5 w-5 text-primary" />
          🚚 Suivi en temps réel
        </h3>
        {lastUpdate && (
          <span className="text-xs text-muted-foreground">
            Mis à jour il y a {Math.floor((Date.now() - lastUpdate.getTime()) / 1000)}s
          </span>
        )}
      </div>

      {driverLocation ? (
        <>
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-primary" />
              <span className="text-sm text-foreground">Livreur en route</span>
            </div>

            {distance && (
              <div className="flex items-center gap-2">
                <Navigation className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">
                  À environ {distance.toFixed(1)} km de chez vous
                </span>
              </div>
            )}

            {order.estimatedDeliveryTime && (
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">
                  Temps estimé : ~{order.estimatedDeliveryTime} min
                </span>
              </div>
            )}

            {order.deliveryDriver?.phone && (
              <a
                href={`tel:${order.deliveryDriver.phone}`}
                className="flex items-center gap-2 text-primary hover:underline text-sm"
              >
                <Phone className="h-4 w-4" />
                Contacter le livreur
              </a>
            )}
          </div>

          <button
            onClick={openMapWithBothLocations}
            className="w-full py-2 px-4 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90 transition-colors flex items-center justify-center gap-2"
          >
            <MapPin className="h-4 w-4" />
            Voir l'itinéraire sur Google Maps
          </button>

          <div className="p-3 bg-muted/30 rounded-lg">
            <p className="text-xs text-muted-foreground text-center">
              ℹ️ La position du livreur est mise à jour toutes les 5 minutes
            </p>
          </div>
        </>
      ) : (
        <div className="p-4 text-center">
          <div className="animate-pulse space-y-2">
            <div className="h-4 bg-muted rounded w-3/4 mx-auto"></div>
            <div className="h-4 bg-muted rounded w-1/2 mx-auto"></div>
          </div>
          <p className="text-sm text-muted-foreground mt-3">
            En attente de la position du livreur...
          </p>
        </div>
      )}
    </div>
  );
};

export default ClientOrderTracking;
