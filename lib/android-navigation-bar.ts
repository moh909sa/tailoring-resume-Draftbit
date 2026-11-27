import { NavigationBar } from 'expo-navigation-bar';
import { Platform } from 'react-native';

export function setAndroidNavigationBar(colorScheme: 'light' | 'dark') {
  if (Platform.OS !== 'android') return;
  // Android's edge-to-edge navigation bar uses the app background.
  NavigationBar.setStyle(colorScheme === 'dark' ? 'light' : 'dark');
}
