import { Link, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Pressable, Text } from 'react-native';
import { StoreProvider } from '../lib/store.tsx';
import { c } from '../lib/theme.ts';

export default function RootLayout() {
  return (
    <StoreProvider>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: c.bg },
          headerTintColor: c.ink,
          headerShadowVisible: false,
          contentStyle: { backgroundColor: c.bg },
          headerBackButtonDisplayMode: 'minimal',
        }}
      >
        <Stack.Screen
          name="index"
          options={{
            title: 'Splitbon',
            headerRight: () => (
              <Link href="/instellingen" asChild>
                <Pressable hitSlop={12} accessibilityLabel="Instellingen">
                  <Text style={{ fontSize: 16, color: c.accent, fontWeight: '600' }}>Instellingen</Text>
                </Pressable>
              </Link>
            ),
          }}
        />
        <Stack.Screen name="bon" options={{ title: 'Klopt de bon?' }} />
        <Stack.Screen name="verdeel" options={{ title: 'Wie had wat?' }} />
        <Stack.Screen name="verzoeken" options={{ title: 'Betaalverzoeken' }} />
        <Stack.Screen name="instellingen" options={{ title: 'Instellingen', presentation: 'modal' }} />
      </Stack>
    </StoreProvider>
  );
}
