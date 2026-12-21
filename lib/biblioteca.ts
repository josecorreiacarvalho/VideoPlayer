import * as MediaLibrary from "expo-media-library/legacy";

export type Video = {
  id: string;
  nome: string;
  uri: string;
  duracao: number;
  largura: number;
  altura: number;
  criadoEm: number;
  pastaId?: string;
};

export type Audio = {
  id: string;
  nome: string;
  uri: string;
  duracao: number;
  criadoEm: number;
  pastaId?: string;
};

export type Pasta = {
  id: string;
  nome: string;
  quantidade: number;
};

type TipoMidia = "video" | "audio";

export async function solicitarPermissao(
  tipo: TipoMidia = "video"
): Promise<boolean> {
  try {
    const atual = await MediaLibrary.getPermissionsAsync(
      false,
      [tipo]
    );

    if (atual.granted) {
      return true;
    }

    if (!atual.canAskAgain) {
      return false;
    }

    const permissao =
      await MediaLibrary.requestPermissionsAsync(
        false,
        [tipo]
      );

    return permissao.granted;
  } catch (erro) {
    console.warn("Erro na permissão de mídia:", erro);
    throw erro;
  }
}

export async function listarVideos(
  pastaId?: string
): Promise<Video[]> {
  const videos: Video[] = [];

  let cursor: string | undefined;

  try {
    do {
      const resultado = await MediaLibrary.getAssetsAsync({
        first: 100,
        ...(cursor ? { after: cursor } : {}),
        mediaType: [MediaLibrary.MediaType.video],
        sortBy: [[MediaLibrary.SortBy.creationTime, false]],
        ...(pastaId ? { album: pastaId } : {}),
      });

      for (const item of resultado.assets) {
        videos.push({
          id: item.id,
          nome: item.filename,
          uri: item.uri,
          duracao: item.duration,
          largura: item.width,
          altura: item.height,
          criadoEm: item.creationTime,
          pastaId: item.albumId,
        });
      }

      if (
        !resultado.hasNextPage ||
        !resultado.endCursor ||
        resultado.endCursor === cursor
      ) {
        break;
      }

      cursor = resultado.endCursor;
    } while (true);

    return videos;
  } catch (erro) {
    console.warn("Erro ao listar vídeos:", erro);
    throw erro;
  }
}

export async function listarAudios(
  pastaId?: string
): Promise<Audio[]> {
  const audios: Audio[] = [];

  let cursor: string | undefined;

  try {
    do {
      const resultado = await MediaLibrary.getAssetsAsync({
        first: 100,
        ...(cursor ? { after: cursor } : {}),
        mediaType: [MediaLibrary.MediaType.audio],
        sortBy: [[MediaLibrary.SortBy.creationTime, false]],
        ...(pastaId ? { album: pastaId } : {}),
      });

      for (const item of resultado.assets) {
        audios.push({
          id: item.id,
          nome: item.filename,
          uri: item.uri,
          duracao: item.duration,
          criadoEm: item.creationTime,
          pastaId: item.albumId,
        });
      }

      if (
        !resultado.hasNextPage ||
        !resultado.endCursor ||
        resultado.endCursor === cursor
      ) {
        break;
      }

      cursor = resultado.endCursor;
    } while (true);

    return audios;
  } catch (erro) {
    console.warn("Erro ao listar áudios:", erro);
    throw erro;
  }
}

export async function listarPastas(
  tipo: TipoMidia = "video"
): Promise<Pasta[]> {
  const albuns = await MediaLibrary.getAlbumsAsync();

  const pastas: Pasta[] = [];

  const mediaType =
    tipo === "audio"
      ? MediaLibrary.MediaType.audio
      : MediaLibrary.MediaType.video;

  for (const album of albuns) {
    const resultado = await MediaLibrary.getAssetsAsync({
      album: album.id,
      first: 1,
      mediaType: [mediaType],
    });

    if (resultado.totalCount > 0) {
      pastas.push({
        id: album.id,
        nome: album.title,
        quantidade: resultado.totalCount,
      });
    }
  }

  return pastas.sort((a, b) =>
    a.nome.localeCompare(b.nome, "pt-BR")
  );
}

export function formatarDuracao(
  segundos: number
): string {
  const total = Math.max(0, Math.floor(segundos));

  const horas = Math.floor(total / 3600);
  const minutos = Math.floor((total % 3600) / 60);
  const resto = total % 60;

  const mm = String(minutos).padStart(2, "0");
  const ss = String(resto).padStart(2, "0");

  if (horas > 0) {
    return `${horas}:${mm}:${ss}`;
  }

  return `${mm}:${ss}`;
}

export function formatarData(data: number): string {
  return new Date(data).toLocaleDateString("pt-BR");
}