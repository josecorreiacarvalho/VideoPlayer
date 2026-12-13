import { useCallback, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Ionicons from "@expo/vector-icons/Ionicons";

import {
  Video,
  listarVideos,
  solicitarPermissao,
  formatarDuracao,
} from "../../lib/biblioteca";

import { listarFavoritos, alternarFavorito } from "../../lib/favoritos";

export default function FavoritosScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [videos, setVideos] = useState<Video[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro("");

    try {
      const permitido = await solicitarPermissao();

      if (!permitido) {
        setErro("Permita o acesso aos vídeos do celular.");
        return;
      }

      const [biblioteca, favoritos] = await Promise.all([
        listarVideos(),
        listarFavoritos(),
      ]);

      setVideos(biblioteca.filter((video) => favoritos.includes(video.id)));
    } catch {
      setErro("Não foi possível carregar os favoritos.");
    } finally {
      setCarregando(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void carregar();
    }, [carregar]),
  );

  async function removerFavorito(id: string) {
    try {
      await alternarFavorito(id);

      setVideos((anteriores) => anteriores.filter((video) => video.id !== id));
    } catch {
      setErro("Não foi possível remover o favorito.");
    }
  }

  return (
    <View
      style={[
        styles.container,
        {
          paddingTop: insets.top + 16,
          paddingBottom: insets.bottom + 84,
        },
      ]}
    >
      <View style={styles.header}>
        <Text style={styles.title}>Favoritos</Text>

        <Text style={styles.subtitle}>Seus vídeos preferidos</Text>
      </View>

      <View style={styles.listHeader}>
        <Text style={styles.quantity}>
          {videos.length} {videos.length === 1 ? "favorito" : "favoritos"}
        </Text>

        <TouchableOpacity onPress={carregar}>
          <Ionicons name="refresh-outline" size={24} color="#38BDF8" />
        </TouchableOpacity>
      </View>

      {carregando ? (
        <View style={styles.empty}>
          <ActivityIndicator size="large" color="#38BDF8" />

          <Text style={styles.description}>Carregando favoritos...</Text>
        </View>
      ) : erro ? (
        <View style={styles.empty}>
          <Ionicons name="alert-circle-outline" size={42} color="#38BDF8" />

          <Text style={styles.description}>{erro}</Text>
        </View>
      ) : (
        <FlatList
          style={styles.list}
          data={videos}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="star-outline" size={48} color="#FBBF24" />

              <Text style={styles.emptyTitle}>Nenhum favorito</Text>

              <Text style={styles.description}>
                Marque seus vídeos preferidos na biblioteca.
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.card}
              activeOpacity={0.8}
              onPress={() =>
                router.push({
                  pathname: "/player",
                  params: {
                    id: item.id,
                    nome: item.nome,
                    uri: item.uri,
                    duracao: String(item.duracao),
                  },
                })
              }
            >
              <View style={styles.thumbnail}>
                <Ionicons name="film-outline" size={32} color="#38BDF8" />
              </View>

              <View style={styles.info}>
                <Text style={styles.name} numberOfLines={2}>
                  {item.nome}
                </Text>

                <Text style={styles.description}>
                  {formatarDuracao(item.duracao)}
                  {"  •  "}
                  {item.largura} × {item.altura}
                </Text>
              </View>

              <TouchableOpacity
                style={styles.favorite}
                onPress={() => removerFavorito(item.id)}
              >
                <Ionicons name="star" size={25} color="#FBBF24" />
              </TouchableOpacity>
            </TouchableOpacity>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 12,
  },

  header: {
    alignItems: "center",
    marginBottom: 18,
  },

  title: {
    fontFamily: "Poppins_700Bold",
    fontSize: 28,
    color: "#F1F5F9",
  },

  subtitle: {
    fontFamily: "Poppins_400Regular",
    fontSize: 12,
    color: "#CBD5E1",
  },

  listHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },

  quantity: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 14,
    color: "#F1F5F9",
  },

  list: {
    flex: 1,
  },

  listContent: {
    gap: 8,
    paddingBottom: 4,
  },

  card: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(15, 30, 48, 0.70)",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "rgba(148, 163, 184, 0.25)",
    padding: 10,
    gap: 12,
    minHeight: 85,
  },

  thumbnail: {
    width: 88,
    height: 62,
    borderRadius: 12,
    backgroundColor: "rgba(56, 189, 248, 0.10)",
    alignItems: "center",
    justifyContent: "center",
  },

  info: {
    flex: 1,
    gap: 5,
  },

  name: {
    fontFamily: "Poppins_500Medium",
    fontSize: 13,
    color: "#F1F5F9",
  },

  description: {
    fontFamily: "Poppins_400Regular",
    fontSize: 11,
    color: "#CBD5E1",
  },

  favorite: {
    padding: 5,
  },

  empty: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 40,
    gap: 12,
  },

  emptyTitle: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 16,
    color: "#F1F5F9",
  },
});
