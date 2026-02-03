import { useEffect, useState } from 'react';
import * as Font from 'expo-font';

export default function useCustomFonts() {
  const [fontsLoaded, setFontsLoaded] = useState(false);

  useEffect(() => {
    async function loadFonts() {
      try {
        await Font.loadAsync({
          'Orbitron': require('../assets/fonts/Orbitron.ttf'),
          'Orbitron-Bold': require('../assets/fonts/Orbitron-Bold.ttf'),
          'Rajdhani': require('../assets/fonts/Rajdhani.ttf'),
          'Rajdhani-Bold': require('../assets/fonts/Rajdhani-Bold.ttf'),
        });
        setFontsLoaded(true);
      } catch (error) {
        console.error('Error loading fonts:', error);
        setFontsLoaded(true); // Fallback to system fonts
      }
    }

    loadFonts();
  }, []);

  return fontsLoaded;
}
