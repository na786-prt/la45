import { Stack } from 'expo-router';
import { Platform } from 'react-native';

export default function Layout() {
  return (
    <>
      {Platform.OS === 'web' && (
        <>
          <title>Triple Win - Lottery Betting App</title>
          <meta name="description" content="Play lottery games and win big with Triple Win" />
          <meta name="theme-color" content="#FFD700" />
          <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
          <meta name="apple-mobile-web-app-capable" content="yes" />
          <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
          <meta name="apple-mobile-web-app-title" content="TripleWin" />
          <link rel="manifest" href="/manifest.json" />
          <link rel="icon" type="image/png" href="/assets/images/favicon.png" />
          <link rel="apple-touch-icon" href="/assets/images/icon-192.png" />
        </>
      )}
      <Stack
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
        }}
      />
    </>
  );
}
