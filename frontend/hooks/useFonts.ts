import { useEffect, useState } from 'react';
import * as Font from 'expo-font';

export default function useCustomFonts() {
  const [fontsLoaded, setFontsLoaded] = useState(false);

  useEffect(() => {
    async function loadFonts() {
      try {
        await Font.loadAsync({
          'Anton-Regular': require('../assets/fonts/Anton-Regular.ttf'),
          'WorkSans-Regular': require('../assets/fonts/WorkSans-Regular.ttf'),
          'WorkSans-Bold': require('../assets/fonts/WorkSans-Bold.ttf'),
        });
        setFontsLoaded(true);
      } catch (error) {
        console.error('Error loading fonts:', error);
      }
    }

    loadFonts();
  }, []);

  return fontsLoaded;
}
