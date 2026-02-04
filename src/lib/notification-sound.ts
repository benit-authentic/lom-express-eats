/**
 * Joue un son de notification en utilisant l'API Web Audio
 */
export const playNotificationSound = () => {
  try {
    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    
    // Créer un oscillateur pour le son
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    // Connecter oscillateur -> gain -> destination
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    // Configuration du son (fréquence et type)
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(800, audioContext.currentTime); // Fréquence de 800Hz
    
    // Configuration du volume (fade in/out pour éviter les clics)
    gainNode.gain.setValueAtTime(0, audioContext.currentTime);
    gainNode.gain.linearRampToValueAtTime(0.3, audioContext.currentTime + 0.01);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
    
    // Jouer le son
    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.5);
    
    // Nettoyer après la lecture
    oscillator.onended = () => {
      audioContext.close();
    };
  } catch (error) {
    console.warn('Unable to play notification sound:', error);
  }
};
