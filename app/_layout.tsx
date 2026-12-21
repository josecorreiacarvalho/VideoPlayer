import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";

import {
  useFonts,
  Poppins_400Regular,
  Poppins_500Medium,
  Poppins_600SemiBold,
  Poppins_700Bold,
} from "@expo-google-fonts/poppins";

import VideoIntentHandler from "../components/VideoIntentHandler";

import { ThemeProvider, useTheme } from "../lib/theme";
import { AudioProvider } from "../lib/audioPlayer";

function RootNavigator() {
  const { colors, escuro } = useTheme();

  return (
    <>
      <StatusBar style={escuro ? "light" : "dark"} />

      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: {
            backgroundColor: colors.background,
          },
        }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="player" />
      </Stack>

      <VideoIntentHandler />
    </>
  );
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Poppins_400Regular,
    Poppins_500Medium,
    Poppins_600SemiBold,
    Poppins_700Bold,
  });

  if (!fontsLoaded) return null;

  return (
    <ThemeProvider>
      <AudioProvider>
        <RootNavigator />
      </AudioProvider>
    </ThemeProvider>
  );
}