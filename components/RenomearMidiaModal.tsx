import { useEffect, useState } from "react";

import {
  ActivityIndicator,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import Ionicons from "@expo/vector-icons/Ionicons";

import { fonts, useTheme } from "../lib/theme";
import { renomearMidia } from "../lib/videoIntent";
import { useAudio } from "../lib/audioPlayer";
import { listarAudios, listarVideos } from "../lib/biblioteca";
import { atualizarVideoRenomeado } from "../lib/historico";

type Props = {
  midia: {
    id: string;
    nome: string;
    uri: string;
  } | null;

  tipo: "video" | "audio";

  onFechar: () => void;
  onRenomeado: (nome: string) => void;
};

export default function RenomearMidiaModal({
  midia,
  tipo,
  onFechar,
  onRenomeado,
}: Props) {
  const { colors } = useTheme();

  const { atualizarAudioRenomeado } = useAudio();

  const [nome, setNome] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");

  const extensao =
    midia?.nome.match(/\.[^.]+$/)?.[0] || "";

  useEffect(() => {
    if (midia) {
      setNome(
        midia.nome.replace(/\.[^.]+$/, "")
      );

      setErro("");
      setSalvando(false);
    }
  }, [midia]);

  async function confirmar() {
    if (!midia || salvando) return;

    if (!nome.trim()) {
      setErro("Informe o novo nome.");
      return;
    }

    setSalvando(true);
    setErro("");

    try {
      const novoNome = await renomearMidia(
        midia.uri,
        nome.trim(),
        tipo
      );

      try {
        if (tipo === "audio") {
          const audios = await listarAudios();

          const atualizado = audios.find(
            (audio) => audio.id === midia.id
          );

          atualizarAudioRenomeado(
            midia.id,
            novoNome,
            atualizado?.uri
          );

        } else {
          const videos = await listarVideos();

          const atualizado = videos.find(
            (video) => video.id === midia.id
          );

          await atualizarVideoRenomeado(
            midia.id,
            novoNome,
            atualizado?.uri
          );
        }

      } catch (erro) {
        console.warn(
          "Erro ao sincronizar mídia renomeada:",
          erro
        );

        if (tipo === "audio") {
          atualizarAudioRenomeado(
            midia.id,
            novoNome
          );
        } else {
          await atualizarVideoRenomeado(
            midia.id,
            novoNome
          ).catch(console.warn);
        }
      }

      onRenomeado(novoNome);
      onFechar();

    } catch (erro) {
      setErro(
        erro instanceof Error
          ? erro.message
          : "Não foi possível renomear o arquivo."
      );

    } finally {
      setSalvando(false);
    }
  }

  const styles = StyleSheet.create({
    overlay: {
      flex: 1,
      backgroundColor: "rgba(0,0,0,0.40)",
      alignItems: "center",
      justifyContent: "center",
      padding: 24,
    },

    card: {
      width: "100%",
      maxWidth: 420,
      backgroundColor: colors.card,
      borderRadius: 24,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 20,
      gap: 12,
      elevation: 8,
    },

    header: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
    },

    title: {
      flex: 1,
      fontFamily: fonts.semibold,
      fontSize: 18,
      color: colors.text,
    },

    description: {
      fontFamily: fonts.regular,
      fontSize: 12,
      color: colors.muted,
    },

    input: {
      minHeight: 50,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.cardSecondary,
      paddingHorizontal: 14,
      fontFamily: fonts.medium,
      fontSize: 14,
      color: colors.text,
    },

    extension: {
      fontFamily: fonts.regular,
      fontSize: 11,
      color: colors.muted,
    },

    error: {
      fontFamily: fonts.medium,
      fontSize: 12,
      color: colors.danger,
    },

    actions: {
      flexDirection: "row",
      gap: 10,
      marginTop: 4,
    },

    cancelButton: {
      flex: 1,
      minHeight: 44,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.cardSecondary,
      alignItems: "center",
      justifyContent: "center",
    },

    confirmButton: {
      flex: 1,
      minHeight: 44,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.primary,
      backgroundColor: colors.primary,
      alignItems: "center",
      justifyContent: "center",
    },

    cancelText: {
      fontFamily: fonts.medium,
      fontSize: 13,
      color: colors.text,
    },

    confirmText: {
      fontFamily: fonts.semibold,
      fontSize: 13,
      color: "#FFFFFF",
    },

    disabled: {
      opacity: 0.6,
    },
  });

  return (
    <Modal
      visible={midia !== null}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={() => {
        if (!salvando) {
          onFechar();
        }
      }}
    >
      <View style={styles.overlay}>
        <View style={styles.card}>

          <View style={styles.header}>
            <Ionicons
              name="pencil-outline"
              size={25}
              color={colors.primary}
            />

            <Text style={styles.title}>
              {tipo === "audio"
                ? "Renomear áudio"
                : "Renomear vídeo"}
            </Text>
          </View>

          <Text style={styles.description}>
            Informe o novo nome do arquivo.
          </Text>

          <TextInput
            style={styles.input}
            value={nome}
            onChangeText={(texto) => {
              setNome(texto);
              setErro("");
            }}
            placeholder="Novo nome"
            placeholderTextColor={colors.muted}
            editable={!salvando}
            selectTextOnFocus
            autoCorrect={false}
          />

          {!!extensao && (
            <Text style={styles.extension}>
              Extensão preservada: {extensao}
            </Text>
          )}

          {!!erro && (
            <Text style={styles.error}>
              {erro}
            </Text>
          )}

          <View style={styles.actions}>
            <TouchableOpacity
              style={[
                styles.cancelButton,
                salvando && styles.disabled,
              ]}
              disabled={salvando}
              onPress={onFechar}
            >
              <Text style={styles.cancelText}>
                Cancelar
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.confirmButton,
                salvando && styles.disabled,
              ]}
              disabled={salvando}
              onPress={() => void confirmar()}
            >
              {salvando ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.confirmText}>
                  Renomear
                </Text>
              )}
            </TouchableOpacity>
          </View>

        </View>
      </View>
    </Modal>
  );
}