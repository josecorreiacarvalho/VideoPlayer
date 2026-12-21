import { useCallback, useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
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
import RenomearMidiaModal from "../../components/RenomearMidiaModal";

type Filtro = "video" | "audio";

type Midia = (Video & { tipo: "video" }) | (Audio & { tipo: "audio" });

const filtros: { id: Filtro; nome: string }[] = [
  { id: "video", nome: "Vídeos" },
  { id: "audio", nome: "Áudios" },
];

export default function FavoritosScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, escuro } = useTheme();

  const styles = useMemo(() => criarEstilos(colors, escuro), [colors, escuro]);

  const [midias, setMidias] = useState<Midia[]>([]);
  const [filtro, setFiltro] = useState<Filtro>("video");
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [confirmarExclusao, setConfirmarExclusao] = useState<Filtro | null>(
    null,
  );
  const [excluindo, setExcluindo] = useState(false);
  const [midiaRenomear, setMidiaRenomear] = useState<Midia | null>(null);
  const {
    atual,
    tocando: audioTocando,
    reproduzir,
    pausar,
    posicao,
    duracao,
    progresso,
    alternarReproducao,
    anterior,
    proximo,
    parar,
  } = useAudio();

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

  async function excluirFavoritos() {
    if (!confirmarExclusao || excluindo) return;
    const tipo = confirmarExclusao;
    setExcluindo(true);
    let falhou = false;
    try {
      const ids = await listarFavoritos(tipo);
      for (const id of new Set(ids)) {
        await alternarFavorito(id, tipo);
      }
    } catch {
      falhou = true;
    } finally {
      setConfirmarExclusao(null);
      await carregar();
      if (falhou) setErro("Não foi possível remover todos os favoritos.");
      setExcluindo(false);
    }
  }

  function atualizarNome(novoNome: string) {
    if (!midiaRenomear) return;
    setMidias((lista) =>
      lista.map((item) =>
        item.id === midiaRenomear.id && item.tipo === midiaRenomear.tipo
          ? { ...item, nome: novoNome }
          : item,
      ),
    );
    void carregar();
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
  async function fecharPlayer() {
    try {
      await parar();
    } catch {
      setErro("Não foi possível encerrar a reprodução.");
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
          style={styles.deleteButton}
          disabled={carregando || excluindo}
          onPress={() => setConfirmarExclusao(filtro)}
        >
          <Ionicons name="trash-outline" size={17} color={colors.danger} />
          <Text style={styles.deleteText}>Excluir favoritos</Text>
        </TouchableOpacity>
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
                    : "Marque seus áudios preferidos na biblioteca."}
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
                    { paddingVertical: 4, minHeight: 83 },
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

                  <View style={styles.actions}>
                    <TouchableOpacity
                      style={styles.actionButton}
                      activeOpacity={0.7}
                      accessibilityLabel="Remover dos favoritos"
                      onPress={(event) => {
                        event.stopPropagation();
                        void removerFavorito(item);
                      }}
                    >
                      <Ionicons name="star" size={22} color="#FBBF24" />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.actionButton}
                      activeOpacity={0.7}
                      accessibilityLabel="Renomear arquivo"
                      onPress={(event) => {
                        event.stopPropagation();
                        setMidiaRenomear(item);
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
        </>
      )}
      {atual && (
        <View style={styles.miniPlayer}>
          <View style={styles.playerRow}>
            <View style={styles.playerIcon}>
              <Ionicons name="musical-notes" size={25} color={colors.primary} />
            </View>

            <View style={styles.info}>
              <Text style={styles.name} numberOfLines={1}>
                {midias.find(
                  (audio) => audio.id === atual.id && audio.tipo === "audio",
                )?.nome ?? atual.nome}
              </Text>

              <Text style={styles.description}>
                {formatarDuracao(posicao)}
                {" / "}
                {formatarDuracao(duracao)}
              </Text>
            </View>

            <TouchableOpacity onPress={anterior} style={styles.control}>
              <Ionicons
                name="play-skip-back"
                size={21}
                color={colors.primary}
              />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={alternarReproducao}
              style={styles.playButton}
            >
              <Ionicons
                name={audioTocando ? "pause" : "play"}
                size={23}
                color="#FFFFFF"
              />
            </TouchableOpacity>

            <TouchableOpacity onPress={proximo} style={styles.control}>
              <Ionicons
                name="play-skip-forward"
                size={21}
                color={colors.primary}
              />
            </TouchableOpacity>
          </View>

          <View style={styles.progressRow}>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${progresso}%` }]} />
            </View>
            <TouchableOpacity
              style={styles.closeButton}
              accessibilityLabel="Fechar reprodutor"
              onPress={() => void fecharPlayer()}
            >
              <Ionicons name="close" size={22} color={colors.muted} />
            </TouchableOpacity>
          </View>
        </View>
      )}
      <Modal
        visible={confirmarExclusao !== null}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => {
          if (!excluindo) setConfirmarExclusao(null);
        }}
      >
        <View style={styles.deleteOverlay}>
          <View style={styles.deleteDialog}>
            <Ionicons
              name={
                filtrados.length === 0
                  ? "information-circle-outline"
                  : "trash-outline"
              }
              size={30}
              color={filtrados.length === 0 ? colors.primary : colors.danger}
            />

            <Text style={styles.deleteTitle}>
              {filtrados.length === 0 ? "Nenhum favorito" : "Excluir favoritos"}
            </Text>

            <Text style={styles.deleteMessage}>
              {filtrados.length === 0
                ? confirmarExclusao === "audio"
                  ? "Não há áudios favoritos para excluir."
                  : "Não há vídeos favoritos para excluir."
                : `Remover todos os ${confirmarExclusao === "audio" ? "áudios" : "vídeos"} dos favoritos? Os arquivos originais serão preservados.`}
            </Text>

            <View style={styles.deleteActions}>
              {filtrados.length === 0 ? (
                <TouchableOpacity
                  style={[
                    styles.confirmDelete,
                    { backgroundColor: colors.primary },
                  ]}
                  onPress={() => setConfirmarExclusao(null)}
                >
                  <Text style={styles.confirmText}>OK</Text>
                </TouchableOpacity>
              ) : (
                <>
                  <TouchableOpacity
                    disabled={excluindo}
                    style={styles.cancelDelete}
                    onPress={() => setConfirmarExclusao(null)}
                  >
                    <Text style={styles.cancelText}>Cancelar</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    disabled={excluindo}
                    style={styles.confirmDelete}
                    onPress={() => void excluirFavoritos()}
                  >
                    {excluindo ? (
                      <ActivityIndicator color="#FFFFFF" />
                    ) : (
                      <Text style={styles.confirmText}>Excluir</Text>
                    )}
                  </TouchableOpacity>
                </>
              )}
            </View>
          </View>
        </View>
      </Modal>
      <RenomearMidiaModal
        midia={midiaRenomear}
        tipo={midiaRenomear?.tipo ?? filtro}
        onFechar={() => setMidiaRenomear(null)}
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

    deleteButton: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 4,
      paddingHorizontal: 8,
      height: 38,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.danger,
      backgroundColor: colors.card,
    },
    deleteText: {
      fontFamily: fonts.medium,
      fontSize: 11,
      color: colors.danger,
    },
    deleteOverlay: {
      flex: 1,
      backgroundColor: "rgba(0,0,0,0.40)",
      justifyContent: "center",
      alignItems: "center",
      padding: 24,
    },
    deleteDialog: {
      width: "100%",
      maxWidth: 420,
      backgroundColor: colors.card,
      borderRadius: 24,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 20,
      gap: 12,
      alignItems: "center",
    },
    deleteTitle: {
      fontFamily: fonts.semibold,
      fontSize: 18,
      color: colors.text,
    },
    deleteMessage: {
      fontFamily: fonts.regular,
      fontSize: 13,
      color: colors.muted,
      textAlign: "center",
    },
    deleteActions: { flexDirection: "row", gap: 10 },
    cancelDelete: {
      flex: 1,
      minHeight: 44,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: "center",
      justifyContent: "center",
    },
    confirmDelete: {
      flex: 1,
      minHeight: 44,
      borderRadius: 14,
      backgroundColor: colors.danger,
      alignItems: "center",
      justifyContent: "center",
    },
    cancelText: { fontFamily: fonts.medium, fontSize: 13, color: colors.text },
    confirmText: { fontFamily: fonts.medium, fontSize: 13, color: "#FFFFFF" },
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
      minHeight: 0,
      overflow: "hidden",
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

    actions: {
      width: 35,
      alignItems: "center",
      justifyContent: "center",
      gap: 2,
    },

    actionButton: {
      width: 35,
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
    miniPlayer: {
      backgroundColor: colors.card,
      borderRadius: 18,
      borderWidth: 1,
      borderTopWidth: 2,
      borderBottomWidth: 4,
      borderColor: colors.border,
      borderTopColor: escuro ? "#475569" : "#FFFFFF",
      borderBottomColor: escuro ? "#020617" : "#94A3B8",
      padding: 6,
      flexShrink: 0,
      marginTop: 4,
      marginBottom: 1,
      gap: 2,
      elevation: 5,
    },

    playerRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
    },

    playerIcon: {
      width: 38,
      height: 38,
      borderRadius: 12,
      backgroundColor: colors.cardSecondary,
      alignItems: "center",
      justifyContent: "center",
    },

    control: {
      padding: 3,
    },

    playButton: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: colors.primary,
      alignItems: "center",
      justifyContent: "center",
    },

    progressRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
    },

    closeButton: {
      width: 24,
      height: 24,
      alignItems: "center",
      justifyContent: "center",
    },

    progressTrack: {
      flex: 1,
      height: 4,
      borderRadius: 4,
      backgroundColor: colors.border,
      overflow: "hidden",
    },

    progressFill: {
      height: "100%",
      backgroundColor: colors.primary,
      borderRadius: 4,
    },
  });
}
