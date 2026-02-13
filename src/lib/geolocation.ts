/**
 * Utilitaires pour le calcul de distances géographiques
 */

/**
 * Calcule la distance entre deux points GPS en utilisant la formule de Haversine
 * @param lat1 - Latitude du point 1 (en degrés)
 * @param lon1 - Longitude du point 1 (en degrés)
 * @param lat2 - Latitude du point 2 (en degrés)
 * @param lon2 - Longitude du point 2 (en degrés)
 * @returns Distance en kilomètres
 */
export function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  // Rayon de la Terre en kilomètres
  const R = 6371;

  // Conversion des degrés en radians
  const toRad = (deg: number) => (deg * Math.PI) / 180;

  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;

  // Arrondir à 2 décimales
  return Math.round(distance * 100) / 100;
}

/**
 * Calcule les frais de livraison en fonction de la distance
 * Tarifs CHEF T: 0-2km = 500F, 2-4km = 500F, 4-5km = 700F, 5km+ = 1000F
 * @param distance - Distance en kilomètres
 * @returns Frais de livraison en FCFA
 */
export function calculateDeliveryFee(distance: number): number {
  if (distance <= 2) {
    return 500;
  } else if (distance <= 4) {
    return 500;
  } else if (distance <= 5) {
    return 700;
  } else {
    return 1000;
  }
}

/**
 * Génère un lien Google Maps pour ouvrir la navigation directement
 * Utilise l'API Directions pour ouvrir l'itinéraire depuis la position actuelle
 * @param latitude - Latitude de destination
 * @param longitude - Longitude de destination
 * @returns URL Google Maps avec navigation
 */
export function generateGoogleMapsUrl(
  latitude: number,
  longitude: number
): string {
  // Format pour ouvrir la navigation depuis la position actuelle du livreur
  return `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}&travelmode=driving`;
}

/**
 * Estime le temps de livraison en fonction de la distance
 * Vitesse moyenne: 30 km/h en ville (trafic inclus)
 * @param distance - Distance en kilomètres
 * @returns Temps estimé en minutes
 */
export function estimateDeliveryTime(distance: number): number {
  const AVERAGE_SPEED_KMH = 30; // Vitesse moyenne en ville avec trafic
  const PREPARATION_TIME = 5; // 5 minutes de préparation

  const travelTimeMinutes = (distance / AVERAGE_SPEED_KMH) * 60;
  const totalTime = Math.ceil(travelTimeMinutes + PREPARATION_TIME);

  return totalTime;
}
