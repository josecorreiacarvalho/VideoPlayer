import { Tabs } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { ImageBackground } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function TabLayout() {
  const insets = useSafeAreaInsets();

  return (
    <ImageBackground
      source={require("../../assets/images/videoplayer-fundo.png")}
      style={{ flex: 1 }}
      resizeMode="cover"
    >
      <Tabs
        screenOptions={{
          headerShown: false,
          sceneStyle: {
            backgroundColor: "transparent",
          },
          tabBarActiveTintColor: "#38BDF8",
          tabBarInactiveTintColor: "#CBD5E1",
          tabBarLabelStyle: {
            fontFamily: "Poppins_500Medium",
            fontSize: 10,
          },
          tabBarStyle: {
            position: "absolute",
            bottom: insets.bottom + 8,
            left: 0,
            right: 0,
            marginHorizontal: 12,
            height: 68,
            borderRadius: 22,
            backgroundColor: "rgba(15, 30, 48, 0.80)",
            borderWidth: 1,
            borderTopWidth: 1,
            borderColor: "rgba(148, 163, 184, 0.25)",
            paddingTop: 8,
            paddingBottom: 8,
            elevation: 0,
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
                color={focused ? "#38BDF8" : "#CBD5E1"}
              />
            ),
          }}
        />

        <Tabs.Screen
          name="pastas"
          options={{
            title: "Pastas",
            tabBarIcon: ({ focused }) => (
              <Ionicons
                name={focused ? "folder" : "folder-outline"}
                size={25}
                color={focused ? "#38BDF8" : "#CBD5E1"}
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
                color={focused ? "#38BDF8" : "#CBD5E1"}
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
                color={focused ? "#38BDF8" : "#CBD5E1"}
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
                color={focused ? "#38BDF8" : "#CBD5E1"}
              />
            ),
          }}
        />
      </Tabs>
    </ImageBackground>
  );
}
