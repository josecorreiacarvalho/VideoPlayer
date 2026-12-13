import AsyncStorage from "@react-native-async-storage/async-storage";

const CHAVE = "@videoplayer:favoritos";

type Listener = () => void;

const listeners = new Set<Listener>();

export async function listarFavoritos(): Promise<string[]> {
  const dados = await AsyncStorage.getItem(CHAVE);

  return dados ? JSON.parse(dados) : [];
}

export async function ehFavorito(
  id: string
): Promise<boolean> {
  const favoritos = await listarFavoritos();

  return favoritos.includes(id);
}

export async function alternarFavorito(
  id: string
): Promise<boolean> {
  const favoritos = await listarFavoritos();

  const existe = favoritos.includes(id);

  const atualizados = existe
    ? favoritos.filter((item) => item !== id)
    : [...favoritos, id];

  await AsyncStorage.setItem(
    CHAVE,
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