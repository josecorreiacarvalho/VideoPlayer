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
import RenomearMidiaModal from "../../components/RenomearMidiaModal";
import { useAudio } from "../../lib/audioPlayer";

import {
  Audio,
  listarAudios,
  solicitarPermissao,
  formatarDuracao,
} from "../../lib/biblioteca";

import { listarFavoritos, alternarFavorito } from "../../lib/favoritos";

import { fonts, useTheme } from "../../lib/theme";

export default function AudiosScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, escuro } = useTheme();

  const styles = useMemo(() => criarEstilos(colors, escuro), [colors, escuro]);

  const [audios, setAudios] = useState<Audio[]>([]);
  const [favoritos, setFavoritos] = useState<string[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [audioRenomear, setAudioRenomear] = useState<Audio | null>(null);

  const {
    atual,
    tocando: audioTocando,
    posicao,
    duracao,
    progresso,
    reproduzir: reproduzirAudio,
    alternarReproducao,
    anterior,
    proximo,
    parar,
  } = useAudio();

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro("");

    try {
      const permitido = await solicitarPermissao("audio");

      if (!permitido) {
        setErro("Permita o acesso aos áudios do celular.");
        return;
      }

      const [lista, marcados] = await Promise.all([
        listarAudios(),
        listarFavoritos("audio"),
      ]);

      setAudios(lista);
      setFavoritos(marcados);
    } catch {
      setErro("Não foi possível carregar os áudios.");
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
      await alternarFavorito(id, "audio");
      setFavoritos(await listarFavoritos("audio"));
    } catch {
      setErro("Não foi possível atualizar os favoritos.");
    }
  }

  function atualizarNome(novoNome: string) {
    if (!audioRenomear) return;
    const id = audioRenomear.id;
    setAudios((lista) => lista.map((audio) =>
      audio.id === id ? { ...audio, nome: novoNome } : audio,
    ));
    void carregar();
  }

  function reproduzir(audio: Audio) {
    try {
      reproduzirAudio(audio, audios);
    } catch {
      setErro("Não foi possível reproduzir este áudio.");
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
          paddingBottom: insets.bottom + (atual ? 78 : 72),
        },
      ]}
    >
      <View style={styles.header}>
        <Text style={styles.title}>Áudios</Text>

        <Text style={styles.subtitle}>Biblioteca de músicas e áudios</Text>
      </View>

      <View style={styles.listHeader}>
        <View style={styles.quantityRow}>
          <Ionicons name="headset-outline" size={21} color={colors.primary} />

          <Text style={styles.quantity}>
            {audios.length} {audios.length === 1 ? "áudio" : "áudios"}
          </Text>
        </View>

        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <TouchableOpacity
            style={styles.refreshButton}
            activeOpacity={0.7}
            onPress={() =>
              router.push({
                pathname: "/pastas",
                params: { tipo: "audio" },
              })
            }
          >
            <Ionicons name="folder-outline" size={23} color={colors.primary} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.refreshButton}
            activeOpacity={0.7}
            onPress={carregar}
          >
            <Ionicons name="refresh-outline" size={23} color={colors.primary} />
          </TouchableOpacity>
        </View>
      </View>

      {carregando ? (
        <View style={styles.empty}>
          <ActivityIndicator size="large" color={colors.primary} />

          <Text style={styles.description}>Carregando áudios...</Text>
        </View>
      ) : erro ? (
        <View style={styles.empty}>
          <Ionicons
            name="alert-circle-outline"
            size={42}
            color={colors.primary}
          />

          <Text style={styles.description}>{erro}</Text>

          <TouchableOpacity style={styles.button} onPress={carregar}>
            <Text style={styles.buttonText}>Tentar novamente</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          style={styles.list}
          data={audios}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons
                name="musical-notes-outline"
                size={48}
                color={colors.primary}
              />

              <Text style={styles.description}>Nenhum áudio encontrado</Text>
            </View>
          }
          renderItem={({ item }) => {
            const selecionado = atual?.id === item.id;
            const tocando = selecionado && audioTocando;

            return (
              <TouchableOpacity
                style={[
                  styles.card,
                  selecionado && {
                    borderColor: colors.primary,
                  },
                ]}
                activeOpacity={0.8}
                onPress={() => reproduzir(item)}
              >
                <View style={styles.thumbnail}>
                  <Ionicons
                    name="musical-notes"
                    size={30}
                    color={colors.primary}
                  />
                </View>

                <View style={styles.info}>
                  <Text style={styles.audioName} numberOfLines={2}>
                    {item.nome}
                  </Text>

                  <Text style={styles.description}>
                    {formatarDuracao(item.duracao)}
                  </Text>
                </View>

                <View style={styles.actions}>
                  <TouchableOpacity
                    style={styles.actionButton}
                    accessibilityLabel="Alternar favorito"
                    onPress={(event) => {
                      event.stopPropagation();
                      void marcarFavorito(item.id);
                    }}
                  >
                    <Ionicons
                      name={favoritos.includes(item.id) ? "star" : "star-outline"}
                      size={22}
                      color={favoritos.includes(item.id) ? "#FBBF24" : colors.muted}
                    />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.actionButton}
                    accessibilityLabel="Renomear áudio"
                    onPress={(event) => {
                      event.stopPropagation();
                      setAudioRenomear(item);
                    }}
                  >
                    <Ionicons name="pencil-outline" size={22} color={colors.muted} />
                  </TouchableOpacity>
                </View>

                <Ionicons
                  name={tocando ? "pause-circle" : "play-circle"}
                  size={34}
                  color={colors.primary}
                />
              </TouchableOpacity>
            );
          }}
        />
      )}

      {atual && (
        <View style={styles.miniPlayer}>
          <View style={styles.playerRow}>
            <View style={styles.playerIcon}>
              <Ionicons name="musical-notes" size={25} color={colors.primary} />
            </View>

            <View style={styles.info}>
              <Text style={styles.audioName} numberOfLines={1}>
                {audios.find((audio) => audio.id === atual.id)?.nome ?? atual.nome}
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
        midia={audioRenomear}
        tipo="audio"
        onFechar={() => setAudioRenomear(null)}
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
      minHeight: 0,
      overflow: "hidden",
    },


    listContent: {
      gap: 8,
      paddingBottom: 0,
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
    },

    thumbnail: {
      width: 62,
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
      gap: 4,
    },

    audioName: {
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
      paddingHorizontal: 18,
      paddingVertical: 10,
      borderRadius: 14,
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
