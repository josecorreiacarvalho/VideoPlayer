import { useCallback, useState } from "react";
import {
  View,
  Text,
  Image,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Ionicons from "@expo/vector-icons/Ionicons";

import {
  Video,
  listarVideos,
  listarAudios,
  listarPastas,
  solicitarPermissao,
  formatarDuracao,
} from "../../lib/biblioteca";

import {
  HistoricoVideo,
  continuarAssistindo,
  maisAssistidos,
} from "../../lib/historico";

import { useTheme } from "../../lib/theme";

export default function InicioScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { colors, escuro } = useTheme();
  const styles = criarEstilos(colors, escuro);

  const [recentes, setRecentes] = useState<Video[]>([]);
  const [continuar, setContinuar] = useState<HistoricoVideo[]>([]);
  const [assistidos, setAssistidos] = useState<HistoricoVideo[]>([]);

  const [totalVideos, setTotalVideos] = useState(0);
  const [totalPastas, setTotalPastas] = useState<number | null>(null);
  const [totalAudios, setTotalAudios] = useState<number | null>(null);
  const [erro, setErro] = useState("");

  const carregar = useCallback(async () => {
    setErro("");

    try {
      const audioPermitido = await solicitarPermissao("audio").catch(() => false);
      const dadosAudio = audioPermitido
        ? await Promise.all([listarAudios(), listarPastas("audio")]).catch(() => null)
        : null;
      setTotalAudios(dadosAudio ? dadosAudio[0].length : null);
      setTotalPastas(null);

      const permitido = await solicitarPermissao();

      if (!permitido) {
        setErro("Permita o acesso aos vídeos.");
        return;
      }

      const [videos, pastas, historico, populares] = await Promise.all([
        listarVideos(),
        listarPastas(),
        continuarAssistindo(),
        maisAssistidos(),
      ]);

      const ids = new Set(videos.map((video) => video.id));

      setTotalVideos(videos.length);
      setTotalPastas(dadosAudio ? new Set([...pastas, ...dadosAudio[1]].map((pasta) => pasta.id)).size : null);

      setRecentes(videos.slice(0, 1));

      setContinuar(historico.filter((video) => ids.has(video.id)).slice(0, 1));

      setAssistidos(populares.filter((video) => ids.has(video.id)).slice(0, 1));
    } catch {
      setErro("Não foi possível carregar a biblioteca.");
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void carregar();
    }, [carregar]),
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
          paddingBottom: insets.bottom + 82,
        },
      ]}
    >
      <View style={styles.header}>
        <Image
          source={require("../../assets/images/mediaplayer-logo.png")}
          style={styles.logo}
          resizeMode="contain"
        />

        <View style={{ flexShrink: 1 }}>
          <Text style={styles.title}>
            Media<Text style={styles.blue}>Player</Text>
          </Text>

          <Text style={styles.subtitle}>Reprodutor de Vídeos e Áudios</Text>
        </View>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Continuar assistindo</Text>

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
                  color={colors.primary}
                />
              </View>

              <View style={styles.videoInfo}>
                <Text style={styles.videoName} numberOfLines={1}>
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
                                    100,
                                ),
                              )
                            : 0
                        }%`,
                      },
                    ]}
                  />
                </View>
              </View>
            </TouchableOpacity>
          ) : (
            <View style={styles.empty}>
              <Ionicons name="time-outline" size={30} color={colors.primary} />

              <Text style={styles.description}>Nenhum vídeo recente</Text>
            </View>
          )}
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Adicionados recentemente</Text>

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
                  color={colors.primary}
                />
              </View>

              <View style={styles.videoInfo}>
                <Text style={styles.videoName} numberOfLines={1}>
                  {recentes[0].nome}
                </Text>

                <Text style={styles.videoDescription}>
                  {formatarDuracao(recentes[0].duracao)}
                  {"  •  "}
                  {recentes[0].largura} × {recentes[0].altura}
                </Text>
              </View>
            </TouchableOpacity>
          ) : (
            <View style={styles.empty}>
              <Ionicons name="film-outline" size={30} color={colors.primary} />

              <Text style={styles.description}>
                {erro || "Nenhum vídeo encontrado"}
              </Text>
            </View>
          )}
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Mais assistidos</Text>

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
                  color={colors.primary}
                />
              </View>

              <View style={styles.videoInfo}>
                <Text style={styles.videoName} numberOfLines={1}>
                  {assistidos[0].nome}
                </Text>

                <Text style={styles.videoDescription}>
                  {assistidos[0].reproducoes}{" "}
                  {assistidos[0].reproducoes === 1
                    ? "reprodução"
                    : "reproduções"}
                </Text>
              </View>
            </TouchableOpacity>
          ) : (
            <View style={styles.empty}>
              <Ionicons
                name="trending-up-outline"
                size={30}
                color={colors.primary}
              />

              <Text style={styles.description}>
                Nenhuma reprodução registrada
              </Text>
            </View>
          )}
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Estatísticas</Text>

          <View style={styles.statistics}>
            <View style={styles.statItem}>
              <Ionicons name="film-outline" size={24} color={colors.primary} />

              <Text style={styles.statValue}>{totalVideos}</Text>

              <Text style={styles.statLabel}>Vídeos</Text>
            </View>

            <View style={styles.separator} />

            <View style={styles.statItem}>
              <Ionicons
                name="headset-outline"
                size={24}
                color={colors.primary}
              />

              <Text style={styles.statValue}>{totalAudios ?? "—"}</Text>

              <Text style={styles.statLabel}>Áudios</Text>
            </View>

            <View style={styles.separator} />

            <View style={styles.statItem}>
              <Ionicons name="folder-outline" size={24} color={colors.primary} />

              <Text style={styles.statValue}>{totalPastas ?? "—"}</Text>

              <Text style={styles.statLabel}>Pastas</Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

function criarEstilos(
  colors: ReturnType<typeof useTheme>["colors"],
  escuro: boolean,
) {
  return StyleSheet.create({
    content: { flexGrow: 1, gap: 8, paddingBottom: 4 },
    container: {
      backgroundColor: colors.background,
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
      fontSize: 25,
      color: colors.text,
    },

    blue: {
      color: colors.primary,
    },

    subtitle: {
      fontFamily: "Poppins_400Regular",
      fontSize: 12,
      color: colors.muted,
    },

    card: {
      backgroundColor: colors.card,
      borderRadius: 22,
      borderWidth: 1,
      borderColor: colors.border,
      borderTopWidth: 2,
      borderBottomWidth: 4,
      borderTopColor: escuro ? "#475569" : "#FFFFFF",
      borderBottomColor: escuro ? "#020617" : "#94A3B8",
      elevation: 5,
      shadowColor: colors.shadow,
      padding: 14,
      flexGrow: 1,
      justifyContent: "center",
      gap: 8,
    },

    cardTitle: {
      fontFamily: "Poppins_600SemiBold",
      fontSize: 16,
      color: colors.text,
    },

    sectionTitle: {
      fontFamily: "Poppins_600SemiBold",
      fontSize: 17,
      color: colors.text,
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
      color: colors.muted,
      textAlign: "center",
    },

    videoRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      minHeight: 70,
    },

    thumbnail: {
      width: 80,
      height: 60,
      borderRadius: 12,
      backgroundColor: colors.cardSecondary,
      alignItems: "center",
      justifyContent: "center",
    },

    videoInfo: {
      flex: 1,
      gap: 4,
    },

    videoName: {
      fontFamily: "Poppins_500Medium",
      fontSize: 13,
      color: colors.text,
    },

    videoDescription: {
      fontFamily: "Poppins_400Regular",
      fontSize: 11,
      color: colors.muted,
    },

    progressTrack: {
      height: 4,
      borderRadius: 4,
      backgroundColor: colors.divider,
      overflow: "hidden",
    },

    progressFill: {
      height: "100%",
      borderRadius: 4,
      backgroundColor: colors.primary,
    },

    statistics: {
      flexDirection: "row",
      alignItems: "center",
      paddingVertical: 14,
    },

    statItem: {
      flex: 1,
      alignItems: "center",
      gap: 2,
    },

    statValue: {
      fontFamily: "Poppins_600SemiBold",
      fontSize: 23,
      color: colors.text,
    },

    statLabel: {
      fontFamily: "Poppins_400Regular",
      fontSize: 11,
      color: colors.muted,
    },

    separator: {
      width: 1,
      height: 52,
      backgroundColor: colors.divider,
    },
  });
}
