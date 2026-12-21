import AsyncStorage from "@react-native-async-storage/async-storage";

const CHAVE_VIDEO = "@videoplayer:favoritos";
const CHAVE_AUDIO = "@mediaplayer:favoritos:audio";

export type TipoFavorito = "video" | "audio";

type Listener = () => void;

const listeners = new Set<Listener>();

function obterChave(tipo: TipoFavorito): string {
  return tipo === "audio" ? CHAVE_AUDIO : CHAVE_VIDEO;
}

export async function listarFavoritos(
  tipo: TipoFavorito = "video"
): Promise<string[]> {
  const dados = await AsyncStorage.getItem(
    obterChave(tipo)
  );

  return dados ? JSON.parse(dados) : [];
}

export async function ehFavorito(
  id: string,
  tipo: TipoFavorito = "video"
): Promise<boolean> {
  const favoritos = await listarFavoritos(tipo);

  return favoritos.includes(id);
}

export async function alternarFavorito(
  id: string,
  tipo: TipoFavorito = "video"
): Promise<boolean> {
  const favoritos = await listarFavoritos(tipo);

  const existe = favoritos.includes(id);

  const atualizados = existe
    ? favoritos.filter((item) => item !== id)
    : [...favoritos, id];

  await AsyncStorage.setItem(
    obterChave(tipo),
    JSON.stringify(atualizados)
  );

  listeners.forEach((listener) => listener());

  return !existe;
}

export function observarFavoritos(
  listener: Listener
): () => void {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}