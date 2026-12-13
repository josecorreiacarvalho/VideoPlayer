import { useCallback, useState } from "react";
import {
  View,
  Text,
  Image,
  StyleSheet,
  TouchableOpacity,
} from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Ionicons from "@expo/vector-icons/Ionicons";

import {
  Video,
  listarVideos,
  listarPastas,
  solicitarPermissao,
  formatarDuracao,
} from "../../lib/biblioteca";

import {
  HistoricoVideo,
  continuarAssistindo,
  maisAssistidos,
} from "../../lib/historico";

export default function InicioScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [recentes, setRecentes] = useState<Video[]>([]);
  const [continuar, setContinuar] = useState<HistoricoVideo[]>([]);
  const [assistidos, setAssistidos] = useState<HistoricoVideo[]>([]);

  const [totalVideos, setTotalVideos] = useState(0);
  const [totalPastas, setTotalPastas] = useState(0);
  const [erro, setErro] = useState("");

  const carregar = useCallback(async () => {
    setErro("");

    try {
      const permitido = await solicitarPermissao();

      if (!permitido) {
        setErro("Permita o acesso aos vídeos.");
        return;
      }

      const [videos, pastas, historico, populares] =
        await Promise.all([
          listarVideos(),
          listarPastas(),
          continuarAssistindo(),
          maisAssistidos(),
        ]);

      const ids = new Set(videos.map((video) => video.id));

      setTotalVideos(videos.length);
      setTotalPastas(pastas.length);

      setRecentes(videos.slice(0, 1));

      setContinuar(
        historico
          .filter((video) => ids.has(video.id))
          .slice(0, 1)
      );

      setAssistidos(
        populares
          .filter((video) => ids.has(video.id))
          .slice(0, 1)
      );
    } catch {
      setErro("Não foi possível carregar a biblioteca.");
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void carregar();
    }, [carregar])
  );

  function abrirVideo(video: Video | HistoricoVideo) {
    router.push({
      pathname: "/player",
      params: {
        id: video.id,
        nome: video.nome,
        uri: video.uri,
        duracao: String(video.duracao),
      },
    });
  }

  return (
    <View
      style={[
        styles.container,
        {
          paddingTop: insets.top + 12,
          paddingBottom: insets.bottom + 86,
        },
      ]}
    >
      <View style={styles.header}>
        <Image
          source={require("../../assets/images/videoplayer-logo.png")}
          style={styles.logo}
          resizeMode="contain"
        />

        <View>
          <Text style={styles.title}>
            Video<Text style={styles.blue}>Player</Text>
          </Text>

          <Text style={styles.subtitle}>
            Reprodutor de Vídeos
          </Text>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>
          Continuar assistindo
        </Text>

        {continuar.length > 0 ? (
          <TouchableOpacity
            style={styles.videoRow}
            activeOpacity={0.8}
            onPress={() => abrirVideo(continuar[0])}
          >
            <View style={styles.thumbnail}>
              <Ionicons
                name="play-circle-outline"
                size={32}
                color="#38BDF8"
              />
            </View>

            <View style={styles.videoInfo}>
              <Text
                style={styles.videoName}
                numberOfLines={1}
              >
                {continuar[0].nome}
              </Text>

              <Text style={styles.videoDescription}>
                {formatarDuracao(continuar[0].posicao)}
                {" / "}
                {formatarDuracao(continuar[0].duracao)}
              </Text>

              <View style={styles.progressTrack}>
                <View
                  style={[
                    styles.progressFill,
                    {
                      width: `${
                        continuar[0].duracao > 0
                          ? Math.min(
                              100,
                              Math.max(
                                0,
                                (continuar[0].posicao /
                                  continuar[0].duracao) *
                                  100
                              )
                            )
                          : 0
                      }%`,
                    },
                  ]}
                />
              </View>
            </View>

            <Ionicons
              name="chevron-forward"
              size={20}
              color="#CBD5E1"
            />
          </TouchableOpacity>
        ) : (
          <View style={styles.empty}>
            <Ionicons
              name="time-outline"
              size={30}
              color="#38BDF8"
            />

            <Text style={styles.description}>
              Nenhum vídeo recente
            </Text>
          </View>
        )}
      </View>

      <Text style={styles.sectionTitle}>
        Adicionados recentemente
      </Text>

      <View style={styles.card}>
        {recentes.length > 0 ? (
          <TouchableOpacity
            style={styles.videoRow}
            activeOpacity={0.8}
            onPress={() => abrirVideo(recentes[0])}
          >
            <View style={styles.thumbnail}>
              <Ionicons
                name="film-outline"
                size={30}
                color="#38BDF8"
              />
            </View>

            <View style={styles.videoInfo}>
              <Text
                style={styles.videoName}
                numberOfLines={1}
              >
                {recentes[0].nome}
              </Text>

              <Text style={styles.videoDescription}>
                {formatarDuracao(recentes[0].duracao)}
                {"  •  "}
                {recentes[0].largura} × {recentes[0].altura}
              </Text>
            </View>

            <Ionicons
              name="chevron-forward"
              size={20}
              color="#CBD5E1"
            />
          </TouchableOpacity>
        ) : (
          <View style={styles.empty}>
            <Ionicons
              name="film-outline"
              size={30}
              color="#38BDF8"
            />

            <Text style={styles.description}>
              {erro || "Nenhum vídeo encontrado"}
            </Text>
          </View>
        )}
      </View>

      <Text style={styles.sectionTitle}>
        Mais assistidos
      </Text>

      <View style={styles.card}>
        {assistidos.length > 0 ? (
          <TouchableOpacity
            style={styles.videoRow}
            activeOpacity={0.8}
            onPress={() => abrirVideo(assistidos[0])}
          >
            <View style={styles.thumbnail}>
              <Ionicons
                name="trending-up-outline"
                size={30}
                color="#38BDF8"
              />
            </View>

            <View style={styles.videoInfo}>
              <Text
                style={styles.videoName}
                numberOfLines={1}
              >
                {assistidos[0].nome}
              </Text>

              <Text style={styles.videoDescription}>
                {assistidos[0].reproducoes}{" "}
                {assistidos[0].reproducoes === 1
                  ? "reprodução"
                  : "reproduções"}
              </Text>
            </View>

            <Ionicons
              name="chevron-forward"
              size={20}
              color="#CBD5E1"
            />
          </TouchableOpacity>
        ) : (
          <View style={styles.empty}>
            <Ionicons
              name="trending-up-outline"
              size={30}
              color="#38BDF8"
            />

            <Text style={styles.description}>
              Nenhuma reprodução registrada
            </Text>
          </View>
        )}
      </View>

      <Text style={styles.sectionTitle}>
        Estatísticas
      </Text>

      <View style={[styles.card, styles.statistics]}>
        <View style={styles.statItem}>
          <Ionicons
            name="film-outline"
            size={24}
            color="#38BDF8"
          />

          <Text style={styles.statValue}>
            {totalVideos}
          </Text>

          <Text style={styles.statLabel}>Vídeos</Text>
        </View>

        <View style={styles.separator} />

        <View style={styles.statItem}>
          <Ionicons
            name="folder-outline"
            size={24}
            color="#38BDF8"
          />

          <Text style={styles.statValue}>
            {totalPastas}
          </Text>

          <Text style={styles.statLabel}>Pastas</Text>
        </View>

        <View style={styles.separator} />

        <View style={styles.statItem}>
          <Ionicons
            name="save-outline"
            size={24}
            color="#38BDF8"
          />

          <Text style={styles.statValue}>—</Text>

          <Text style={styles.statLabel}>Ocupados</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 12,
    gap: 8,
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    marginBottom: 8,
  },

  logo: {
    width: 85,
    height: 85,
  },

  title: {
    fontFamily: "Poppins_700Bold",
    fontSize: 28,
    color: "#F1F5F9",
  },

  blue: {
    color: "#38BDF8",
  },

  subtitle: {
    fontFamily: "Poppins_400Regular",
    fontSize: 12,
    color: "#CBD5E1",
  },

  card: {
    backgroundColor: "rgba(15, 30, 48, 0.70)",
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "rgba(148, 163, 184, 0.25)",
    padding: 12,
  },

  cardTitle: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 16,
    color: "#F1F5F9",
  },

  sectionTitle: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 17,
    color: "#F1F5F9",
  },

  empty: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 8,
    gap: 4,
  },

  description: {
    fontFamily: "Poppins_400Regular",
    fontSize: 12,
    color: "#CBD5E1",
    textAlign: "center",
  },

  videoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 64,
  },

  thumbnail: {
    width: 76,
    height: 52,
    borderRadius: 12,
    backgroundColor: "rgba(56, 189, 248, 0.10)",
    alignItems: "center",
    justifyContent: "center",
  },

  videoInfo: {
    flex: 1,
    gap: 4,
  },

  videoName: {
    fontFamily: "Poppins_500Medium",
    fontSize: 12,
    color: "#F1F5F9",
  },

  videoDescription: {
    fontFamily: "Poppins_400Regular",
    fontSize: 11,
    color: "#CBD5E1",
  },

  progressTrack: {
    height: 4,
    borderRadius: 4,
    backgroundColor: "#334155",
    overflow: "hidden",
  },

  progressFill: {
    height: "100%",
    borderRadius: 4,
    backgroundColor: "#38BDF8",
  },

  statistics: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
  },

  statItem: {
    flex: 1,
    alignItems: "center",
    gap: 2,
  },

  statValue: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 19,
    color: "#F1F5F9",
  },

  statLabel: {
    fontFamily: "Poppins_400Regular",
    fontSize: 11,
    color: "#CBD5E1",
  },

  separator: {
    width: 1,
    height: 40,
    backgroundColor: "rgba(148, 163, 184, 0.20)",
  },
});