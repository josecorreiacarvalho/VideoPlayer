import { useCallback, useMemo, useState } from "react";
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
import { fonts, useTheme } from "../../lib/theme";
import RenomearMidiaModal from "../../components/RenomearMidiaModal";

export default function VideosScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, escuro } = useTheme();

  const styles = useMemo(
    () => criarEstilos(colors, escuro),
    [colors, escuro],
  );

  const [videos, setVideos] = useState<Video[]>([]);
  const [favoritos, setFavoritos] = useState<string[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  const [videoRenomear, setVideoRenomear] =
    useState<Video | null>(null);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro("");

    try {
      const permitido = await solicitarPermissao();

      if (!permitido) {
        setErro("Permita o acesso aos vídeos do celular.");
        return;
      }

      const [lista, marcados] = await Promise.all([
        listarVideos(),
        listarFavoritos(),
      ]);

      setVideos(lista);
      setFavoritos(marcados);
    } catch {
      setErro("Não foi possível carregar os vídeos.");
    } finally {
      setCarregando(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void carregar();
    }, [carregar]),
  );

  async function marcarFavorito(id: string) {
    try {
      await alternarFavorito(id);
      setFavoritos(await listarFavoritos());
    } catch {
      setErro("Não foi possível atualizar os favoritos.");
    }
  }

  function atualizarNome(novoNome: string) {
    if (!videoRenomear) return;

    const id = videoRenomear.id;

    setVideos((lista) =>
      lista.map((video) =>
        video.id === id
          ? { ...video, nome: novoNome }
          : video,
      ),
    );

    void carregar();
  }

  function abrirVideo(item: Video) {
    router.push({
      pathname: "/player",
      params: {
        id: item.id,
        nome: item.nome,
        uri: item.uri,
        duracao: String(item.duracao),
      },
    });
  }

  return (
    <View
      style={[
        styles.container,
        {
          paddingTop: insets.top + 16,
          paddingBottom: insets.bottom + 78,
        },
      ]}
    >
      <View style={styles.header}>
        <Text style={styles.title}>Vídeos</Text>

        <Text style={styles.subtitle}>
          Biblioteca do dispositivo
        </Text>
      </View>

      <View style={styles.listHeader}>
        <View style={styles.quantityRow}>
          <Ionicons
            name="film-outline"
            size={21}
            color={colors.primary}
          />

          <Text style={styles.quantity}>
            {videos.length}{" "}
            {videos.length === 1 ? "vídeo" : "vídeos"}
          </Text>
        </View>

        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 8,
          }}
        >
          <TouchableOpacity
            style={styles.refreshButton}
            activeOpacity={0.7}
            onPress={() =>
              router.push({
                pathname: "/pastas",
                params: { tipo: "video" },
              })
            }
          >
            <Ionicons
              name="folder-outline"
              size={23}
              color={colors.primary}
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.refreshButton}
            activeOpacity={0.7}
            onPress={carregar}
          >
            <Ionicons
              name="refresh-outline"
              size={23}
              color={colors.primary}
            />
          </TouchableOpacity>
        </View>
      </View>

      {carregando ? (
        <View style={styles.empty}>
          <ActivityIndicator
            size="large"
            color={colors.primary}
          />

          <Text style={styles.emptyText}>
            Carregando vídeos...
          </Text>
        </View>
      ) : erro ? (
        <View style={styles.empty}>
          <Ionicons
            name="alert-circle-outline"
            size={42}
            color={colors.primary}
          />

          <Text style={styles.emptyText}>{erro}</Text>

          <TouchableOpacity
            style={styles.button}
            onPress={carregar}
          >
            <Text style={styles.buttonText}>
              Tentar novamente
            </Text>
          </TouchableOpacity>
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
              <Ionicons
                name="film-outline"
                size={48}
                color={colors.primary}
              />

              <Text style={styles.emptyText}>
                Nenhum vídeo encontrado
              </Text>
            </View>
          }
          renderItem={({ item }) => {
            const favorito = favoritos.includes(item.id);

            return (
              <TouchableOpacity
                style={styles.card}
                activeOpacity={0.8}
                onPress={() => abrirVideo(item)}
              >
                <View style={styles.thumbnail}>
                  <Ionicons
                    name="film-outline"
                    size={32}
                    color={colors.primary}
                  />

                  <View style={styles.playBadge}>
                    <Ionicons
                      name="play"
                      size={11}
                      color="#FFFFFF"
                    />
                  </View>
                </View>

                <View style={styles.info}>
                  <Text
                    style={styles.videoName}
                    numberOfLines={2}
                  >
                    {item.nome}
                  </Text>

                  <Text style={styles.description}>
                    {formatarDuracao(item.duracao)}
                    {"  •  "}
                    {item.largura} × {item.altura}
                  </Text>
                </View>

                <View style={styles.actions}>
                  <TouchableOpacity
                    style={styles.actionButton}
                    activeOpacity={0.7}
                    accessibilityLabel={
                      favorito
                        ? "Remover dos favoritos"
                        : "Adicionar aos favoritos"
                    }
                    onPress={(event) => {
                      event.stopPropagation();
                      void marcarFavorito(item.id);
                    }}
                  >
                    <Ionicons
                      name={
                        favorito ? "star" : "star-outline"
                      }
                      size={22}
                      color={
                        favorito ? "#FBBF24" : colors.muted
                      }
                    />
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.actionButton}
                    activeOpacity={0.7}
                    accessibilityLabel="Renomear vídeo"
                    onPress={(event) => {
                      event.stopPropagation();
                      setVideoRenomear(item);
                    }}
                  >
                    <Ionicons
                      name="pencil-outline"
                      size={22}
                      color={colors.muted}
                    />
                  </TouchableOpacity>
                </View>
              </TouchableOpacity>
            );
          }}
        />
      )}

      <RenomearMidiaModal
        midia={videoRenomear}
        tipo="video"
        onFechar={() => setVideoRenomear(null)}
        onRenomeado={atualizarNome}
      />
    </View>
  );
}

function criarEstilos(
  colors: ReturnType<typeof useTheme>["colors"],
  escuro: boolean,
) {
  return StyleSheet.create({
    container: {
      flex: 1,
      paddingHorizontal: 12,
      backgroundColor: colors.background,
    },

    header: {
      alignItems: "center",
      marginBottom: 6,
    },

    title: {
      fontFamily: fonts.bold,
      fontSize: 28,
      color: colors.text,
    },

    subtitle: {
      fontFamily: fonts.regular,
      fontSize: 12,
      color: colors.muted,
    },

    listHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginTop: 8,
      marginBottom: 10,
      paddingHorizontal: 4,
    },

    quantityRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
    },

    quantity: {
      fontFamily: fonts.semibold,
      fontSize: 14,
      color: colors.text,
    },

    refreshButton: {
      width: 38,
      height: 38,
      borderRadius: 12,
      backgroundColor: colors.cardSecondary,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: "center",
      justifyContent: "center",
    },

    list: {
      flex: 1,
    },

    listContent: {
      gap: 8,
      paddingBottom: 0,
    },

    card: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.card,
      borderRadius: 18,
      borderWidth: 1,
      borderTopWidth: 2,
      borderBottomWidth: 4,
      borderColor: colors.border,
      borderTopColor: escuro ? "#475569" : "#FFFFFF",
      borderBottomColor: escuro ? "#020617" : "#94A3B8",
      padding: 10,
      gap: 12,
      minHeight: 92,
      elevation: 4,
      shadowColor: colors.shadow,
      shadowOffset: {
        width: 0,
        height: 3,
      },
      shadowOpacity: 0.25,
      shadowRadius: 4,
    },

    thumbnail: {
      width: 88,
      height: 62,
      borderRadius: 12,
      backgroundColor: colors.cardSecondary,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: "center",
      justifyContent: "center",
    },

    playBadge: {
      position: "absolute",
      bottom: 4,
      right: 4,
      width: 20,
      height: 20,
      borderRadius: 10,
      backgroundColor: colors.primary,
      alignItems: "center",
      justifyContent: "center",
    },

    info: {
      flex: 1,
      minWidth: 0,
      gap: 5,
    },

    videoName: {
      fontFamily: fonts.medium,
      fontSize: 13,
      color: colors.text,
    },

    description: {
      fontFamily: fonts.regular,
      fontSize: 11,
      color: colors.muted,
    },

    actions: {
      width: 34,
      alignItems: "center",
      justifyContent: "center",
      gap: 2,
    },

    actionButton: {
      width: 34,
      height: 30,
      alignItems: "center",
      justifyContent: "center",
    },

    empty: {
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 40,
      gap: 12,
    },

    emptyText: {
      fontFamily: fonts.regular,
      fontSize: 12,
      color: colors.muted,
      textAlign: "center",
    },

    button: {
      backgroundColor: colors.primary,
      paddingHorizontal: 18,
      paddingVertical: 10,
      borderRadius: 14,
    },

    buttonText: {
      fontFamily: fonts.medium,
      fontSize: 13,
      color: "#FFFFFF",
    },
  });
}