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
import { useAudio } from "../../lib/audioPlayer";

import {
  Video,
  Audio,
  listarVideos,
  listarAudios,
  solicitarPermissao,
  formatarDuracao,
} from "../../lib/biblioteca";

import { listarFavoritos, alternarFavorito } from "../../lib/favoritos";

import { fonts, useTheme } from "../../lib/theme";

type Filtro = "todos" | "video" | "audio";

type Midia = (Video & { tipo: "video" }) | (Audio & { tipo: "audio" });

const filtros: { id: Filtro; nome: string }[] = [
  { id: "todos", nome: "Todos" },
  { id: "video", nome: "Vídeos" },
  { id: "audio", nome: "Áudios" },
];

export default function FavoritosScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, escuro } = useTheme();

  const styles = useMemo(() => criarEstilos(colors, escuro), [colors, escuro]);

  const [midias, setMidias] = useState<Midia[]>([]);
  const [filtro, setFiltro] = useState<Filtro>("todos");
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const { atual, tocando: audioTocando, reproduzir, pausar } = useAudio();

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro("");

    try {
      const [favoritosVideo, favoritosAudio] = await Promise.all([
        listarFavoritos("video"),
        listarFavoritos("audio"),
      ]);

      const resultado: Midia[] = [];

      if (favoritosVideo.length > 0) {
        const permitido = await solicitarPermissao("video");

        if (permitido) {
          const videos = await listarVideos();

          resultado.push(
            ...videos
              .filter((item) => favoritosVideo.includes(item.id))
              .map((item) => ({
                ...item,
                tipo: "video" as const,
              })),
          );
        } else {
          setErro("Permita o acesso aos vídeos favoritos.");
        }
      }

      if (favoritosAudio.length > 0) {
        const permitido = await solicitarPermissao("audio");

        if (permitido) {
          const audios = await listarAudios();

          resultado.push(
            ...audios
              .filter((item) => favoritosAudio.includes(item.id))
              .map((item) => ({
                ...item,
                tipo: "audio" as const,
              })),
          );
        } else {
          setErro("Permita o acesso aos áudios favoritos.");
        }
      }

      resultado.sort((a, b) => b.criadoEm - a.criadoEm);

      setMidias(resultado);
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

  const filtrados = useMemo(() => {
    if (filtro === "todos") return midias;

    return midias.filter((item) => item.tipo === filtro);
  }, [midias, filtro]);

  async function removerFavorito(item: Midia) {
    try {
      await alternarFavorito(item.id, item.tipo);

      setMidias((anteriores) =>
        anteriores.filter(
          (midia) => midia.id !== item.id || midia.tipo !== item.tipo,
        ),
      );
    } catch {
      setErro("Não foi possível remover o favorito.");
    }
  }

  function abrirMidia(item: Midia) {
    if (item.tipo === "video") {
      pausar();

      router.push({
        pathname: "/player",
        params: {
          id: item.id,
          nome: item.nome,
          uri: item.uri,
          duracao: String(item.duracao),
        },
      });

      return;
    }

    try {
      const fila = midias.filter(
        (midia): midia is Audio & { tipo: "audio" } => midia.tipo === "audio",
      );

      reproduzir(item, fila);
    } catch {
      setErro("Não foi possível reproduzir o áudio.");
    }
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
        <Text style={styles.title}>Favoritos</Text>

        <Text style={styles.subtitle}>Suas mídias preferidas</Text>
      </View>

      <View style={styles.filters}>
        {filtros.map((item) => {
          const selecionado = filtro === item.id;

          return (
            <TouchableOpacity
              key={item.id}
              activeOpacity={0.7}
              onPress={() => setFiltro(item.id)}
              style={[styles.filterButton, selecionado && styles.filterActive]}
            >
              <Text
                style={[
                  styles.filterText,
                  selecionado && styles.filterTextActive,
                ]}
              >
                {item.nome}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={styles.listHeader}>
        <View style={styles.quantityRow}>
          <Ionicons name="star-outline" size={21} color={colors.primary} />

          <Text style={styles.quantity}>
            {filtrados.length}{" "}
            {filtrados.length === 1 ? "favorito" : "favoritos"}
          </Text>
        </View>

        <TouchableOpacity
          style={styles.refreshButton}
          activeOpacity={0.7}
          onPress={carregar}
        >
          <Ionicons name="refresh-outline" size={23} color={colors.primary} />
        </TouchableOpacity>
      </View>

      {carregando ? (
        <View style={styles.empty}>
          <ActivityIndicator size="large" color={colors.primary} />

          <Text style={styles.emptyText}>Carregando favoritos...</Text>
        </View>
      ) : (
        <>
          {!!erro && (
            <TouchableOpacity style={styles.errorCard} onPress={carregar}>
              <Ionicons
                name="alert-circle-outline"
                size={23}
                color={colors.danger}
              />

              <Text style={styles.errorText}>
                {erro} Toque para tentar novamente.
              </Text>
            </TouchableOpacity>
          )}

          <FlatList
            style={styles.list}
            data={filtrados}
            keyExtractor={(item) => `${item.tipo}:${item.id}`}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.listContent}
            ListEmptyComponent={
              <View style={styles.empty}>
                <Ionicons name="star-outline" size={48} color="#FBBF24" />

                <Text style={styles.emptyTitle}>Nenhum favorito</Text>

                <Text style={styles.emptyText}>
                  {filtro === "video"
                    ? "Marque seus vídeos preferidos na biblioteca."
                    : filtro === "audio"
                      ? "Marque seus áudios preferidos na biblioteca."
                      : "Marque seus vídeos e áudios preferidos na biblioteca."}
                </Text>
              </View>
            }
            renderItem={({ item }) => {
              const tocando =
                item.tipo === "audio" && atual?.id === item.id && audioTocando;

              return (
                <TouchableOpacity
                  style={[
                    styles.card,
                    tocando && {
                      borderColor: colors.primary,
                    },
                  ]}
                  activeOpacity={0.8}
                  onPress={() => abrirMidia(item)}
                >
                  <View style={styles.thumbnail}>
                    <Ionicons
                      name={
                        item.tipo === "video"
                          ? "film-outline"
                          : "musical-notes-outline"
                      }
                      size={32}
                      color={colors.primary}
                    />

                    <View style={styles.playBadge}>
                      <Ionicons
                        name={tocando ? "pause" : "play"}
                        size={11}
                        color="#FFFFFF"
                      />
                    </View>
                  </View>

                  <View style={styles.info}>
                    <Text style={styles.name} numberOfLines={2}>
                      {item.nome}
                    </Text>

                    <Text style={styles.description}>
                      {formatarDuracao(item.duracao)}
                      {"  •  "}
                      {item.tipo === "video"
                        ? `${item.largura} × ${item.altura}`
                        : "Áudio"}
                    </Text>
                  </View>

                  <TouchableOpacity
                    style={styles.favorite}
                    activeOpacity={0.7}
                    onPress={() => removerFavorito(item)}
                  >
                    <Ionicons name="star" size={25} color="#FBBF24" />
                  </TouchableOpacity>
                </TouchableOpacity>
              );
            }}
          />
        </>
      )}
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
      marginBottom: 12,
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

    filters: {
      flexDirection: "row",
      backgroundColor: colors.card,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 5,
      gap: 5,
    },

    filterButton: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.cardSecondary,
      borderRadius: 11,
      paddingVertical: 9,
    },

    filterActive: {
      backgroundColor: colors.primary,
      elevation: 2,
    },

    filterText: {
      fontFamily: fonts.medium,
      fontSize: 12,
      color: colors.text,
    },

    filterTextActive: {
      color: escuro ? "#10233F" : "#FFFFFF",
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
      paddingBottom: 4,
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
      minHeight: 85,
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

    name: {
      fontFamily: fonts.medium,
      fontSize: 13,
      color: colors.text,
    },

    description: {
      fontFamily: fonts.regular,
      fontSize: 11,
      color: colors.muted,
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
      fontFamily: fonts.semibold,
      fontSize: 16,
      color: colors.text,
    },

    emptyText: {
      fontFamily: fonts.regular,
      fontSize: 12,
      color: colors.muted,
      textAlign: "center",
    },

    errorCard: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.card,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.danger,
      padding: 10,
      marginBottom: 8,
      gap: 8,
    },

    errorText: {
      flex: 1,
      fontFamily: fonts.regular,
      fontSize: 11,
      color: colors.danger,
    },
  });
}
