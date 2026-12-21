import AsyncStorage from "@react-native-async-storage/async-storage";

const CHAVE = "@videoplayer:historico";

export type HistoricoVideo = {
  id: string;
  nome: string;
  uri: string;
  posicao: number;
  duracao: number;
  reproducoes: number;
  ultimaReproducao: number;
};

export async function listarHistorico(): Promise<HistoricoVideo[]> {
  const dados = await AsyncStorage.getItem(CHAVE);

  const historico: HistoricoVideo[] = dados
    ? JSON.parse(dados)
    : [];

  return historico.sort(
    (a, b) => b.ultimaReproducao - a.ultimaReproducao
  );
}

export async function registrarReproducao(
  video: Omit<
    HistoricoVideo,
    "reproducoes" | "ultimaReproducao"
  >
): Promise<void> {
  const historico = await listarHistorico();

  const anterior = historico.find(
    (item) => item.id === video.id
  );

  const registro: HistoricoVideo = {
    ...video,
    reproducoes: (anterior?.reproducoes ?? 0) + 1,
    ultimaReproducao: Date.now(),
  };

  const atualizados = [
    registro,
    ...historico.filter((item) => item.id !== video.id),
  ];

  await AsyncStorage.setItem(
    CHAVE,
    JSON.stringify(atualizados)
  );
}

export async function salvarPosicao(
  id: string,
  posicao: number
): Promise<void> {
  const historico = await listarHistorico();

  const atualizados = historico.map((item) =>
    item.id === id
      ? { ...item, posicao }
      : item
  );

  await AsyncStorage.setItem(
    CHAVE,
    JSON.stringify(atualizados)
  );
}

export async function atualizarVideoRenomeado(
  id: string,
  nome: string,
  uri?: string
): Promise<void> {
  const historico = await listarHistorico();

  if (!historico.some((item) => item.id === id)) {
    return;
  }

  const atualizados = historico.map((item) =>
    item.id === id
      ? {
          ...item,
          nome,
          uri: uri ?? item.uri,
        }
      : item
  );

  await AsyncStorage.setItem(
    CHAVE,
    JSON.stringify(atualizados)
  );
}

export async function continuarAssistindo() {
  const historico = await listarHistorico();

  return historico.filter(
    (item) =>
      item.posicao > 0 &&
      item.posicao < item.duracao - 3
  );
}

export async function maisAssistidos() {
  const historico = await listarHistorico();

  return historico.sort(
    (a, b) => b.reproducoes - a.reproducoes
  );
}

export async function limparHistorico(): Promise<void> {
  await AsyncStorage.removeItem(CHAVE);
}