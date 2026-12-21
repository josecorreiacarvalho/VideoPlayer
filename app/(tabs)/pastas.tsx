import { useCallback, useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";

import {
  useFocusEffect,
  useLocalSearchParams,
  useRouter,
} from "expo-router";

import { useSafeAreaInsets } from "react-native-safe-area-context";
import Ionicons from "@expo/vector-icons/Ionicons";

import {
  Pasta,
  Video,
  Audio,
  listarPastas,
  listarVideos,
  listarAudios,
  solicitarPermissao,
  formatarDuracao,
} from "../../lib/biblioteca";

import { fonts, useTheme } from "../../lib/theme";
import { useAudio } from "../../lib/audioPlayer";
import { listarFavoritos, alternarFavorito } from "../../lib/favoritos";
import RenomearMidiaModal from "../../components/RenomearMidiaModal";

type Tipo = "video" | "audio";

export default function PastasScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ tipo?: string }>();
  const { colors, escuro } = useTheme();

  const styles = useMemo(
    () => criarEstilos(colors, escuro),
    [colors, escuro]
  );

  const tipo: Tipo =
    params.tipo === "audio" ? "audio" : "video";

  const [pastas, setPastas] = useState<Pasta[]>([]);
  const [pastaAtual, setPastaAtual] = useState<Pasta | null>(null);
  const [arquivos, setArquivos] = useState<(Video | Audio)[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [favoritos, setFavoritos] = useState<string[]>([]);
  const [midiaRenomear, setMidiaRenomear] = useState<Video | Audio | null>(null);

  const {
    atual,
    tocando: audioTocando,
    reproduzir,
    pausar,
    posicao, duracao, progresso, alternarReproducao, anterior, proximo, parar,
  } = useAudio();

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro("");

    try {
      if (!(await solicitarPermissao(tipo))) {
        setErro("Permita o acesso aos arquivos do celular.");
        return;
      }

      const [lista, marcados] = await Promise.all([
        listarPastas(tipo), listarFavoritos(tipo),
      ]);
      setPastas(lista);
      setFavoritos(marcados);
    } catch {
      setErro("Não foi possível carregar as pastas.");
    } finally {
      setCarregando(false);
    }
  }, [tipo]);

  useFocusEffect(
    useCallback(() => {
      setPastaAtual(null);
      setArquivos([]);
      void carregar();
    }, [carregar])
  );

  async function abrirPasta(pasta: Pasta) {
    setPastaAtual(pasta);
    setArquivos([]);
    setCarregando(true);
    setErro("");

    try {
      setArquivos(
        tipo === "audio"
          ? await listarAudios(pasta.id)
          : await listarVideos(pasta.id)
      );
    } catch {
      setErro("Não foi possível abrir esta pasta.");
    } finally {
      setCarregando(false);
    }
  }

  async function marcarFavorito(id: string) {
    try {
      await alternarFavorito(id, tipo);
      setFavoritos(await listarFavoritos(tipo));
    } catch {
      setErro("Não foi possível atualizar os favoritos.");
    }
  }

  function atualizarNome(novoNome: string) {
    if (!midiaRenomear) return;
    const id = midiaRenomear.id;
    setArquivos(lista => lista.map(item =>
      item.id === id ? { ...item, nome: novoNome } : item
    ));
    if (pastaAtual) void abrirPasta(pastaAtual);
  }

  function voltar() {
    if (pastaAtual) {
      setPastaAtual(null);
      setArquivos([]);
      setErro("");
      return;
    }

    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace(
        tipo === "audio" ? "/audios" : "/videos"
      );
    }
  }

  function atualizar() {
    if (pastaAtual) {
      void abrirPasta(pastaAtual);
    } else {
      void carregar();
    }
  }

  function abrirArquivo(item: Video | Audio) {
    if (tipo === "video") {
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
      reproduzir(item, arquivos);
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
          paddingBottom:
            insets.bottom + 84,
        },
      ]}
    >
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          activeOpacity={0.7}
          onPress={voltar}
        >
          <Ionicons
            name="arrow-back"
            size={24}
            color={colors.primary}
          />
        </TouchableOpacity>

        <View style={styles.headerInfo}>
          <Text style={styles.title} numberOfLines={1}>
            {pastaAtual ? pastaAtual.nome : "Pastas"}
          </Text>

          <Text style={styles.subtitle}>
            {tipo === "audio"
              ? "Biblioteca de áudios"
              : "Biblioteca de vídeos"}
          </Text>
        </View>

        <TouchableOpacity
          style={styles.refreshButton}
          activeOpacity={0.7}
          onPress={atualizar}
        >
          <Ionicons
            name="refresh-outline"
            size={23}
            color={colors.primary}
          />
        </TouchableOpacity>
      </View>

      <View style={styles.quantityRow}>
        <Ionicons
          name={
            pastaAtual
              ? tipo === "audio"
                ? "musical-notes-outline"
                : "film-outline"
              : "folder-outline"
          }
          size={21}
          color={colors.primary}
        />

        <Text style={styles.quantity}>
          {pastaAtual
            ? `${arquivos.length} ${
                arquivos.length === 1
                  ? "arquivo"
                  : "arquivos"
              }`
            : `${pastas.length} ${
                pastas.length === 1
                  ? "pasta"
                  : "pastas"
              }`}
        </Text>
      </View>

      {carregando ? (
        <View style={styles.empty}>
          <ActivityIndicator
            size="large"
            color={colors.primary}
          />

          <Text style={styles.description}>
            Carregando...
          </Text>
        </View>
      ) : erro ? (
        <View style={styles.empty}>
          <Ionicons
            name="alert-circle-outline"
            size={44}
            color={colors.danger}
          />

          <Text style={styles.description}>{erro}</Text>

          <TouchableOpacity
            style={styles.button}
            onPress={atualizar}
          >
            <Text style={styles.buttonText}>
              Tentar novamente
            </Text>
          </TouchableOpacity>
        </View>
      ) : pastaAtual ? (
        <FlatList
          style={styles.list}
          data={arquivos}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons
                name="folder-open-outline"
                size={48}
                color={colors.primary}
              />

              <Text style={styles.description}>
                Nenhum arquivo nesta pasta.
              </Text>
            </View>
          }
          renderItem={({ item }) => {
            const tocando =
              tipo === "audio" &&
              atual?.id === item.id &&
              audioTocando;

            return (
              <TouchableOpacity
                style={[
                  styles.card,
                  tocando && {
                    borderColor: colors.primary,
                  },
                ]}
                activeOpacity={0.8}
                onPress={() => abrirArquivo(item)}
              >
                <View style={styles.thumbnail}>
                  <Ionicons
                    name={
                      tipo === "audio"
                        ? "musical-notes-outline"
                        : "film-outline"
                    }
                    size={32}
                    color={colors.primary}
                  />
                </View>

                <View style={styles.info}>
                  <Text
                    style={styles.name}
                    numberOfLines={2}
                  >
                    {item.nome}
                  </Text>

                  <Text style={styles.description}>
                    {formatarDuracao(item.duracao)}
                  </Text>
                </View>

                <View style={styles.actions}>
                  <TouchableOpacity
                    style={styles.actionButton}
                    accessibilityLabel={favoritos.includes(item.id) ? "Remover dos favoritos" : "Adicionar aos favoritos"}
                    onPress={(event) => {
                      event.stopPropagation();
                      void marcarFavorito(item.id);
                    }}
                  >
                    <Ionicons name={favoritos.includes(item.id) ? "star" : "star-outline"} size={22} color={favoritos.includes(item.id) ? "#FBBF24" : colors.muted} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.actionButton}
                    accessibilityLabel="Renomear arquivo"
                    onPress={(event) => {
                      event.stopPropagation();
                      setMidiaRenomear(item);
                    }}
                  >
                    <Ionicons name="pencil-outline" size={22} color={colors.muted} />
                  </TouchableOpacity>
                </View>

                <Ionicons
                  name={
                    tocando
                      ? "pause-circle"
                      : "play-circle"
                  }
                  size={32}
                  color={colors.primary}
                />
              </TouchableOpacity>
            );
          }}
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
              <Ionicons
                name="folder-open-outline"
                size={48}
                color={colors.primary}
              />

              <Text style={styles.description}>
                Nenhuma pasta encontrada.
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
                <Ionicons
                  name="folder"
                  size={38}
                  color={colors.primary}
                />
              </View>

              <View style={styles.info}>
                <Text
                  style={styles.name}
                  numberOfLines={2}
                >
                  {item.nome}
                </Text>

                <Text style={styles.description}>
                  {item.quantidade}{" "}
                  {tipo === "audio"
                    ? item.quantidade === 1
                      ? "áudio"
                      : "áudios"
                    : item.quantidade === 1
                      ? "vídeo"
                      : "vídeos"}
                </Text>
              </View>
            </TouchableOpacity>
          )}
        />
      )}
      {tipo === "audio" && atual && (
        <View style={styles.miniPlayer}>
          <View style={styles.playerRow}>
            <View style={styles.playerIcon}>
              <Ionicons name="musical-notes" size={25} color={colors.primary} />
            </View>

            <View style={styles.info}>
              <Text style={styles.name} numberOfLines={1}>
                {arquivos.find((audio) => audio.id === atual.id)?.nome ?? atual.nome}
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
      <RenomearMidiaModal
        midia={midiaRenomear}
        tipo={tipo}
        onFechar={() => setMidiaRenomear(null)}
        onRenomeado={atualizarNome}
      />
    </View>
  );
}

function criarEstilos(
  colors: ReturnType<typeof useTheme>["colors"],
  escuro: boolean
) {
  return StyleSheet.create({
    container: {
      flex: 1,
      paddingHorizontal: 12,
      backgroundColor: colors.background,
    },

    header: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      marginBottom: 12,
    },

    headerInfo: {
      flex: 1,
      minWidth: 0,
      alignItems: "center",
    },

    title: {
      fontFamily: fonts.bold,
      fontSize: 25,
      color: colors.text,
    },

    subtitle: {
      fontFamily: fonts.regular,
      fontSize: 12,
      color: colors.muted,
    },

    backButton: {
      width: 38,
      height: 38,
      borderRadius: 12,
      backgroundColor: colors.cardSecondary,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: "center",
      justifyContent: "center",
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

    quantityRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      marginBottom: 12,
      paddingHorizontal: 4,
    },

    quantity: {
      fontFamily: fonts.semibold,
      fontSize: 14,
      color: colors.text,
    },

    list: {
      flex: 1,
      minHeight: 0,
      overflow: "hidden",
    },

    listContent: {
      gap: 8,
      paddingBottom: 12,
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
      paddingHorizontal: 10,
      paddingVertical: 4,
      gap: 12,
      minHeight: 80.5,
      elevation: 4,
      shadowColor: colors.shadow,
      shadowOffset: {
        width: 0,
        height: 3,
      },
      shadowOpacity: 0.25,
      shadowRadius: 4,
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

    thumbnail: {
      width: 72,
      height: 62,
      borderRadius: 12,
      backgroundColor: colors.cardSecondary,
      borderWidth: 1,
      borderColor: colors.border,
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

    empty: {
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 40,
      gap: 12,
    },

    button: {
      backgroundColor: colors.primary,
      borderRadius: 14,
      paddingHorizontal: 18,
      paddingVertical: 10,
    },

    buttonText: {
      fontFamily: fonts.medium,
      fontSize: 13,
      color: "#FFFFFF",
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
      padding: 8,
      flexShrink: 0,
      marginTop: 4,
      marginBottom: 4,
      gap: 4,
      elevation: 5,
    },

    playerRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
    },

    playerIcon: {
      width: 42,
      height: 42,
      borderRadius: 12,
      backgroundColor: colors.cardSecondary,
      alignItems: "center",
      justifyContent: "center",
    },

    control: {
      padding: 3,
    },

    playButton: {
      width: 40,
      height: 40,
      borderRadius: 20,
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
      width: 26,
      height: 26,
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