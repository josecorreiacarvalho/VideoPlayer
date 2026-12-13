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

import { limparHistorico } from "../../lib/historico";

export default function AjustesScreen() {
  const insets = useSafeAreaInsets();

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
          paddingBottom: insets.bottom + 84,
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
              source={require("../../assets/images/videoplayer-logo.png")}
              style={styles.logo}
              resizeMode="contain"
            />

            <View style={styles.info}>
              <Text style={styles.appName}>
                Video
                <Text style={styles.blue}>Player</Text>
              </Text>

              <Text style={styles.description}>
                Reprodutor de vídeos
              </Text>

              <Text style={styles.version}>
                Versão {versao}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.sectionHeader}>
            <Ionicons
              name="time-outline"
              size={25}
              color="#38BDF8"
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
              color="#F87171"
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
              color="#CBD5E1"
            />
          </TouchableOpacity>
        </View>

        <View style={styles.card}>
          <View style={styles.sectionHeader}>
            <Ionicons
              name="shield-checkmark-outline"
              size={25}
              color="#38BDF8"
            />

            <Text style={styles.sectionTitle}>
              Privacidade
            </Text>
          </View>

          <Text style={styles.description}>
            Seus vídeos permanecem armazenados no
            dispositivo. O VideoPlayer não precisa
            enviar seus arquivos para a internet.
          </Text>
        </View>

        <View style={styles.card}>
          <View style={styles.sectionHeader}>
            <Ionicons
              name="code-slash-outline"
              size={25}
              color="#38BDF8"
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
                style={styles.signature}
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
              color={confirmar ? "#F87171" : "#38BDF8"}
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

  content: {
    gap: 10,
    paddingBottom: 4,
  },

  card: {
    backgroundColor: "rgba(15, 30, 48, 0.70)",
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "rgba(148, 163, 184, 0.25)",
    padding: 14,
    gap: 12,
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
    color: "#F1F5F9",
  },

  blue: {
    color: "#38BDF8",
  },

  description: {
    fontFamily: "Poppins_400Regular",
    fontSize: 12,
    color: "#CBD5E1",
    lineHeight: 19,
  },

  version: {
    fontFamily: "Poppins_500Medium",
    fontSize: 12,
    color: "#38BDF8",
  },

  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },

  sectionTitle: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 15,
    color: "#F1F5F9",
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
    color: "#F1F5F9",
  },

  signatureArea: {
    flex: 1,
    gap: 4,
  },

  developerName: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 13,
    color: "#F1F5F9",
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
  width: 130,
  height: 130,
  borderRadius: 12,
  transform: [{ translateY: -18 }],
},

  overlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.65)",
    justifyContent: "center",
    paddingHorizontal: 24,
  },

  modal: {
    backgroundColor: "#17283D",
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "rgba(148, 163, 184, 0.30)",
    padding: 22,
    alignItems: "center",
    gap: 14,
  },

  modalTitle: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 18,
    color: "#F1F5F9",
  },

  modalText: {
    fontFamily: "Poppins_400Regular",
    fontSize: 13,
    color: "#CBD5E1",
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
    backgroundColor: "#1685ED",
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