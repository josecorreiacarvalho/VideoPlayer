import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  createContext,
  ReactNode,
  useContext,
  useEffect,
  useState,
} from "react";
import { useColorScheme } from "react-native";

export type Tema = "claro" | "escuro" | "sistema";

const CHAVE_TEMA = "@mediaplayer_tema";

export const fonts = {
  regular: "Poppins_400Regular",
  medium: "Poppins_500Medium",
  semibold: "Poppins_600SemiBold",
  bold: "Poppins_700Bold",
};

const temaClaro = {
  background: "#F1F5F9",
  card: "#FFFFFF",
  cardSecondary: "#E0F2FE",
  primary: "#0878E8",
  secondary: "#38BDF8",
  text: "#10233F",
  muted: "#64748B",
  border: "#CBD5E1",
  tabBar: "#FFFFFF",
  divider: "#E2E8F0",
  shadow: "#94A3B8",
  white: "#FFFFFF",
  danger: "#DC2626",
  success: "#16A34A",
};

const temaEscuro = {
  background: "#182536",
  card: "#24364B",
  cardSecondary: "#30465E",
  primary: "#38BDF8",
  secondary: "#7DD3FC",
  text: "#F8FAFC",
  muted: "#B8C5D6",
  border: "#465A70",
  tabBar: "#24364B",
  divider: "#3B4F65",
  shadow: "#000000",
  white: "#FFFFFF",
  danger: "#F87171",
  success: "#4ADE80",
};

type Cores = typeof temaClaro;

type ThemeContextType = {
  tema: Tema;
  escuro: boolean;
  colors: Cores;
  alterarTema: (novoTema: Tema) => Promise<void>;
};

const ThemeContext =
  createContext<ThemeContextType | null>(null);

export function ThemeProvider({
  children,
}: {
  children: ReactNode;
}) {
  const sistema = useColorScheme();

  const [tema, setTema] = useState<Tema>("claro");
  const [carregado, setCarregado] = useState(false);

  useEffect(() => {
    async function carregarTema() {
      try {
        const salvo = await AsyncStorage.getItem(CHAVE_TEMA);

        if (
          salvo === "claro" ||
          salvo === "escuro" ||
          salvo === "sistema"
        ) {
          setTema(salvo);
        }
      } catch (erro) {
        console.warn("Erro ao carregar tema:", erro);
      } finally {
        setCarregado(true);
      }
    }

    void carregarTema();
  }, []);

  async function alterarTema(novoTema: Tema) {
    setTema(novoTema);

    try {
      await AsyncStorage.setItem(CHAVE_TEMA, novoTema);
    } catch (erro) {
      console.warn("Erro ao salvar tema:", erro);
    }
  }

  const escuro =
    tema === "escuro" ||
    (tema === "sistema" && sistema === "dark");

  const colors = escuro ? temaEscuro : temaClaro;

  if (!carregado) {
    return null;
  }

  return (
    <ThemeContext.Provider
      value={{
        tema,
        escuro,
        colors,
        alterarTema,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const contexto = useContext(ThemeContext);

  if (!contexto) {
    throw new Error(
      "useTheme deve ser utilizado dentro de ThemeProvider."
    );
  }

  return contexto;
}