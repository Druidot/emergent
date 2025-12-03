import { Stack } from 'expo-router';
import { useEffect } from 'react';
import { initDatabase, seedInitialData } from '../services/database';

export default function RootLayout() {
  useEffect(() => {
    const setup = async () => {
      try {
        await initDatabase();
        await seedInitialData();
      } catch (error) {
        console.error('Setup error:', error);
      }
    };
    setup();
  }, []);

  return (
    <Stack
      screenOptions={{
        headerShown: false,
      }}
    />
  );
}
