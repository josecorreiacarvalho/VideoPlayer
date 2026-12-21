import { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Modal,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Ionicons from "@expo/vector-icons/Ionicons";
import Constants from "expo-constants";

import { useTheme, type Tema } from "../../lib/theme";

import { limparHistorico } from "../../lib/historico";

export default function AjustesScreen() {
  const insets = useSafeAreaInsets();
  const { colors, escuro, tema, alterarTema } = useTheme();
  const styles = criarEstilos(colors, escuro);
  const opcoes: { valor: Tema; titulo: string; icone: "sunny-outline" | "moon-outline" | "phone-portrait-outline" }[] = [
    { valor: "claro", titulo: "Claro", icone: "sunny-outline" },
    { valor: "escuro", titulo: "Escuro", icone: "moon-outline" },
    { valor: "sistema", titulo: "Sistema", icone: "phone-portrait-outline" },
  ];

  const [confirmar, setConfirmar] = useState(false);
  const [mensagem, setMensagem] = useState("");

  const versao = Constants.expoConfig?.version ?? "1.0.0";

  async function apagarHistorico() {
    try {
      await limparHistorico();
      setMensagem("Histórico apagado com sucesso.");
    } catch {
      setMensagem("Não foi possível apagar o histórico.");
    }

    setConfirmar(false);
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
        <Text style={styles.title}>Ajustes</Text>

        <Text style={styles.subtitle}>
          Informações e preferências
        </Text>
      </View>

      <ScrollView 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <View style={styles.card}>
          <View style={styles.appInfo}>
            <Image
              source={require("../../assets/images/mediaplayer-logo.png")}
              style={styles.logo}
              resizeMode="contain"
            />

            <View style={styles.info}>
              <Text style={styles.appName}>
                Media
                <Text style={styles.blue}>Player</Text>
              </Text>

              <Text style={styles.description}>
                Reprodutor de vídeos e áudios
              </Text>

              <Text style={styles.version}>
                Versão {versao}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.sectionHeader}>
            <Ionicons name="color-palette-outline" size={25} color={colors.primary} />
            <Text style={styles.sectionTitle}>Aparência</Text>
          </View>
          <Text style={styles.description}>Escolha o tema do aplicativo.</Text>
          <View style={styles.temas}>
            {opcoes.map((opcao) => {
              const ativo = tema === opcao.valor;
              return (
                <TouchableOpacity
                  key={opcao.valor}
                  style={[styles.temaButton, ativo && styles.temaAtivo]}
                  activeOpacity={0.8}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: ativo }}
                  onPress={() => void alterarTema(opcao.valor)}
                >
                  <Ionicons name={opcao.icone} size={24} color={ativo ? "#FFFFFF" : colors.primary} />
                  <Text style={[styles.temaTexto, ativo && styles.temaTextoAtivo]}>{opcao.titulo}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.sectionHeader}>
            <Ionicons
              name="time-outline"
              size={25}
              color={colors.primary}
            />

            <Text style={styles.sectionTitle}>
              Histórico
            </Text>
          </View>

          <TouchableOpacity
            style={styles.option}
            activeOpacity={0.8}
            onPress={() => setConfirmar(true)}
          >
            <Ionicons
              name="trash-outline"
              size={24}
              color={colors.danger}
            />

            <View style={styles.info}>
              <Text style={styles.optionTitle}>
                Limpar histórico
              </Text>

              <Text style={styles.description}>
                Apagar o histórico de reprodução
              </Text>
            </View>

            <Ionicons
              name="chevron-forward"
              size={20}
              color={colors.muted}
            />
          </TouchableOpacity>
        </View>

        <View style={styles.card}>
          <View style={styles.sectionHeader}>
            <Ionicons
              name="shield-checkmark-outline"
              size={25}
              color={colors.primary}
            />

            <Text style={styles.sectionTitle}>
              Privacidade
            </Text>
          </View>

          <Text style={styles.description}>
            Seus vídeos e áudios permanecem armazenados no
            dispositivo. O MediaPlayer não precisa
            enviar seus arquivos para a internet.
          </Text>
        </View>

        <View style={styles.card}>
          <View style={styles.sectionHeader}>
            <Ionicons
              name="code-slash-outline"
              size={25}
              color={colors.primary}
            />

            <Text style={styles.sectionTitle}>
              Desenvolvimento
            </Text>
          </View>

          <View style={styles.developer}>
            <View style={styles.signatureArea}>
              <Text style={styles.description}>
                Desenvolvido por
              </Text>

              <Text style={styles.developerName}>
                José Correia Carvalho
              </Text>

              <Image
                source={require("../../assets/images/rubrica-dark.png")}
                style={[styles.signature, { tintColor: colors.text }]}
                resizeMode="contain"
              />
            </View>

            <Image
              source={require("../../assets/images/foto-jose.png")}
              style={styles.photo}
              resizeMode="cover"
            />
          </View>
        </View>
      </ScrollView>

      <Modal
        visible={confirmar || mensagem.length > 0}
        transparent
        animationType="fade"
        onRequestClose={() => {
          setConfirmar(false);
          setMensagem("");
        }}
      >
        <View style={styles.overlay}>
          <View style={styles.modal}>
            <Ionicons
              name={
                confirmar
                  ? "trash-outline"
                  : "information-circle-outline"
              }
              size={38}
              color={confirmar ? colors.danger : colors.primary}
            />

            <Text style={styles.modalTitle}>
              {confirmar ? "Limpar histórico?" : "Histórico"}
            </Text>

            <Text style={styles.modalText}>
              {confirmar
                ? "O histórico de reprodução será apagado. Seus vídeos e favoritos serão preservados."
                : mensagem}
            </Text>

            <View style={styles.buttons}>
              {confirmar ? (
                <>
                  <TouchableOpacity
                    style={styles.cancelButton}
                    onPress={() => setConfirmar(false)}
                  >
                    <Text style={styles.buttonText}>
                      Cancelar
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.deleteButton}
                    onPress={apagarHistorico}
                  >
                    <Text style={styles.buttonText}>
                      Limpar
                    </Text>
                  </TouchableOpacity>
                </>
              ) : (
                <TouchableOpacity
                  style={styles.okButton}
                  onPress={() => setMensagem("")}
                >
                  <Text style={styles.buttonText}>
                    OK
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function criarEstilos(colors: ReturnType<typeof useTheme>["colors"], escuro: boolean) {
  return StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 12,
    backgroundColor: colors.background,
  },

  header: {
    alignItems: "center",
    marginBottom: 4,
  },

  title: {
    fontFamily: "Poppins_700Bold",
    fontSize: 28,
    color: colors.text,
  },

  subtitle: {
    fontFamily: "Poppins_400Regular",
    fontSize: 12,
    color: colors.muted,
  },

  content: {
    gap: 10,
    paddingBottom: 4,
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
    elevation: 4,
    padding: 10,
    gap: 0,
  },

  temas: {
    flexDirection: "row",
    gap: 8,
  },
  temaButton: {
    flex: 1,
    minHeight: 64,
    borderRadius: 14,
    backgroundColor: colors.cardSecondary,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  temaAtivo: {
    backgroundColor: "#0756C9",
    borderColor: "#0756C9",
  },
  temaTexto: {
    fontFamily: "Poppins_500Medium",
    fontSize: 12,
    color: colors.text,
  },
  temaTextoAtivo: {
    color: "#FFFFFF",
  },
  appInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },

  logo: {
    width: 85,
    height: 85,
  },

  info: {
    flex: 1,
    gap: 4,
  },

  appName: {
    fontFamily: "Poppins_700Bold",
    fontSize: 24,
    color: colors.text,
  },

  blue: {
    color: colors.primary,
  },

  description: {
    fontFamily: "Poppins_400Regular",
    fontSize: 12,
    color: colors.muted,
    lineHeight: 19,
  },

  version: {
    fontFamily: "Poppins_500Medium",
    fontSize: 12,
    color: colors.primary,
  },

  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },

  sectionTitle: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 15,
    color: colors.text,
  },

  option: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 8,
  },

  optionTitle: {
    fontFamily: "Poppins_500Medium",
    fontSize: 13,
    color: colors.text,
  },

  signatureArea: {
    flex: 1,
    gap: 4,
  },

  developerName: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 13,
    color: colors.text,
  },

  signature: {
    width: "100%",
    height: 48,
  },

developer: {
  flexDirection: "row",
  alignItems: "center",
  gap: 12,
  height: 85,
},

photo: {
  width: 110,
  height: 110,
  borderRadius: 12,
  transform: [{ translateY: - 13 }],
},

  overlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.65)",
    justifyContent: "center",
    paddingHorizontal: 24,
  },

  modal: {
    backgroundColor: colors.card,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 22,
    alignItems: "center",
    gap: 14,
  },

  modalTitle: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 18,
    color: colors.text,
  },

  modalText: {
    fontFamily: "Poppins_400Regular",
    fontSize: 13,
    color: colors.muted,
    textAlign: "center",
    lineHeight: 21,
  },

  buttons: {
    flexDirection: "row",
    gap: 10,
    width: "100%",
    marginTop: 6,
  },

  cancelButton: {
    flex: 1,
    backgroundColor: "#334155",
    borderRadius: 14,
    padding: 12,
    alignItems: "center",
  },

  deleteButton: {
    flex: 1,
    backgroundColor: "#DC2626",
    borderRadius: 14,
    padding: 12,
    alignItems: "center",
  },

  okButton: {
    flex: 1,
    backgroundColor: "#0756C9",
    borderRadius: 14,
    padding: 12,
    alignItems: "center",
  },

  buttonText: {
    fontFamily: "Poppins_500Medium",
    fontSize: 13,
    color: "#FFFFFF",
  },
});
}
