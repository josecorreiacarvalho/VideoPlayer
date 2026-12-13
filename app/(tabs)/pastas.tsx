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
  Pasta,
  Video,
  listarPastas,
  listarVideos,
  solicitarPermissao,
  formatarDuracao,
} from "../../lib/biblioteca";

export default function PastasScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [pastas, setPastas] = useState<Pasta[]>([]);
  const [videos, setVideos] = useState<Video[]>([]);
  const [pastaAtual, setPastaAtual] = useState<Pasta | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro("");
    setPastaAtual(null);

    try {
      const permitido = await solicitarPermissao();

      if (!permitido) {
        setErro("Permita o acesso aos vídeos do celular.");
        return;
      }

      setPastas(await listarPastas());
    } catch {
      setErro("Não foi possível carregar as pastas.");
    } finally {
      setCarregando(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void carregar();
    }, [carregar]),
  );

  async function abrirPasta(pasta: Pasta) {
    setPastaAtual(pasta);
    setVideos([]);
    setCarregando(true);
    setErro("");

    try {
      setVideos(await listarVideos(pasta.id));
    } catch {
      setErro("Não foi possível abrir esta pasta.");
    } finally {
      setCarregando(false);
    }
  }

  function voltar() {
    setPastaAtual(null);
    setVideos([]);
    setErro("");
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
        <Text style={styles.title}>Pastas</Text>

        <Text style={styles.subtitle}>Vídeos organizados por pasta</Text>
      </View>

      <View style={styles.listHeader}>
        {pastaAtual ? (
          <TouchableOpacity
            style={styles.back}
            onPress={voltar}
            disabled={carregando}
          >
            <Ionicons name="arrow-back" size={24} color="#38BDF8" />

            <Text style={styles.quantity}>{pastaAtual.nome}</Text>
          </TouchableOpacity>
        ) : (
          <Text style={styles.quantity}>{pastas.length} pastas</Text>
        )}

        <TouchableOpacity
          disabled={carregando}
          onPress={() => (pastaAtual ? abrirPasta(pastaAtual) : carregar())}
        >
          <Ionicons name="refresh-outline" size={24} color="#38BDF8" />
        </TouchableOpacity>
      </View>

      {carregando ? (
        <View style={styles.empty}>
          <ActivityIndicator size="large" color="#38BDF8" />

          <Text style={styles.description}>Carregando...</Text>
        </View>
      ) : erro ? (
        <View style={styles.empty}>
          <Ionicons name="alert-circle-outline" size={42} color="#38BDF8" />

          <Text style={styles.description}>{erro}</Text>
        </View>
      ) : pastaAtual ? (
        <FlatList
          style={styles.list}
          data={videos}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.description}>Nenhum vídeo nesta pasta</Text>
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
                <Ionicons name="film-outline" size={30} color="#38BDF8" />
              </View>

              <View style={styles.info}>
                <Text style={styles.name} numberOfLines={2}>
                  {item.nome}
                </Text>

                <Text style={styles.description}>
                  {formatarDuracao(item.duracao)}
                </Text>
              </View>
            </TouchableOpacity>
          )}
        />
      ) : (
        <FlatList
          style={styles.list}
          data={pastas}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="folder-open-outline" size={48} color="#38BDF8" />

              <Text style={styles.description}>
                Nenhuma pasta com vídeos encontrada
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.card}
              activeOpacity={0.8}
              onPress={() => abrirPasta(item)}
            >
              <View style={styles.thumbnail}>
                <Ionicons name="folder" size={38} color="#38BDF8" />
              </View>

              <View style={styles.info}>
                <Text style={styles.name}>{item.nome}</Text>

                <Text style={styles.description}>
                  {item.quantidade} {item.quantidade === 1 ? "vídeo" : "vídeos"}
                </Text>
              </View>

              <Ionicons name="chevron-forward" size={22} color="#CBD5E1" />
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

  back: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flex: 1,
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
    width: 76,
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
    fontSize: 14,
    color: "#F1F5F9",
  },

  description: {
    fontFamily: "Poppins_400Regular",
    fontSize: 12,
    color: "#CBD5E1",
  },

  empty: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 40,
    gap: 12,
  },
});
