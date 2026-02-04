import { useState, useEffect } from 'react';
import { Platform } from 'react-native';

interface PWADetails {
  isInstallable: boolean;
  platform: 'ios' | 'android' | 'web' | 'desktop' | 'unknown';
  canInstall: boolean;
}

export default function usePWA(): PWADetetails {
  const [isInstallable, setIsInstallable] = useState(false);
  const [platform, setPlatform] = useState<PWADetetails['platform']>('unknown');

  useEffect(() => {
    // Check if running in browser
    if (typeof window === 'undefined') return;

    // Detect platform
    const userAgent = window.navigator.userAgent;
    if (/iPad|iPhone|iPod/.test(userAgent)) {
      setPlatform('ios');
    } else if (/android/.test(userAgent)) {
      setPlatform('android');
    } else if (/Win|Mac|Linux/.test(userAgent)) {
      setPlatform('desktop');
    } else {
      setPlatform('web');
    }

    // Check if app is already installed
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches;
    if (isStandalone) {
      setIsInstallable(false);
      return;
    }

    // Listen for install prompt
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setIsInstallable(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    // Listen for app installed
    const handleAppInstalled = () => {
      setIsInstallable(false);
    };

    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt as any);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  return {
    isInstallable,
    platform,
    canInstall: isInstallable && platform !== 'unknown',
  };
}

// Hook to register service worker
export function useServiceWorker() {
  useEffect(() => {
    // Only run in browser
    if (typeof window === 'undefined') return;
    if (Platform.OS !== 'web') return;

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/sw.js')
        .then((registration) => {
          console.log('[SW] Service Worker registered:', registration.scope);
        })
        .catch((error) => {
          console.log('[SW] Service Worker registration failed:', error);
        });
    }
  }, []);
}
