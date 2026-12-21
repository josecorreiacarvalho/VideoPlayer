import { Tabs } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { fonts, useTheme } from "../../lib/theme";

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  const { colors, escuro } = useTheme();

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: colors.background,
      }}
    >
      <Tabs
        screenOptions={{
          headerShown: false,

          sceneStyle: {
            backgroundColor: colors.background,
          },

          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.muted,
          tabBarStyle: {
            position: "absolute",
            bottom: insets.bottom + 8,
            left: 0,
            right: 0,
            marginHorizontal: 12,
            height: 68,
            borderRadius: 22,
            backgroundColor: colors.tabBar,
            borderWidth: 1,
            borderTopWidth: 1,
            borderColor: colors.border,
            paddingTop: 8,
            paddingBottom: 8,
            elevation: 0,
            shadowOpacity: 0,
          },
        }}
      >
        <Tabs.Screen
          name="videos"
          options={{
            title: "Vídeos",
            tabBarIcon: ({ focused }) => (
              <Ionicons
                name={focused ? "film" : "film-outline"}
                size={25}
                color={focused ? colors.primary : colors.muted}
              />
            ),
          }}
        />

        <Tabs.Screen
          name="audios"
          options={{
            title: "Áudios",
            tabBarIcon: ({ focused }) => (
              <Ionicons
                name={focused ? "headset" : "headset-outline"}
                size={25}
                color={focused ? colors.primary : colors.muted}
              />
            ),
          }}
        />

        <Tabs.Screen
          name="index"
          options={{
            title: "Início",
            tabBarIcon: ({ focused }) => (
              <Ionicons
                name={focused ? "grid" : "grid-outline"}
                size={29}
                color={focused ? colors.primary : colors.muted}
              />
            ),
          }}
        />

        <Tabs.Screen
          name="favoritos"
          options={{
            title: "Favoritos",
            tabBarIcon: ({ focused }) => (
              <Ionicons
                name={focused ? "star" : "star-outline"}
                size={25}
                color={focused ? colors.primary : colors.muted}
              />
            ),
          }}
        />

        <Tabs.Screen
          name="ajustes"
          options={{
            title: "Ajustes",
            tabBarIcon: ({ focused }) => (
              <Ionicons
                name={focused ? "settings" : "settings-outline"}
                size={25}
                color={focused ? colors.primary : colors.muted}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="pastas"
          options={{
            href: null,
          }}
        />
      </Tabs>
    </View>
  );
}
