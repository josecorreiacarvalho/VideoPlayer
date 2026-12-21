import { requireOptionalNativeModule } from "expo-modules-core";

export type MidiaRecebida = {
  id: string;
  nome: string;
  uri: string;
  duracao: string;
  tipo?: "video" | "audio";
};

export type VideoRecebido = MidiaRecebida;

type VideoIntentNative = {
  getInitialVideo(): Promise<MidiaRecebida | null>;

  compartilharVideo(address: string): Promise<void>;

  compartilharAudio(address: string): Promise<void>;

  addListener(
    eventName: "onVideoReceived",
    listener: (midia: MidiaRecebida) => void,
  ): {
    remove(): void;
  };
};

const VideoIntent =
  requireOptionalNativeModule<VideoIntentNative>(
    "VideoIntent"
  );

export async function obterVideoInicial(): Promise<MidiaRecebida | null> {
  if (!VideoIntent) {
    return null;
  }

  return VideoIntent.getInitialVideo();
}

export function observarVideosRecebidos(
  listener: (midia: MidiaRecebida) => void,
) {
  if (!VideoIntent) {
    return () => {};
  }

  const subscription = VideoIntent.addListener(
    "onVideoReceived",
    listener
  );

  return () => subscription.remove();
}

export async function compartilharVideo(
  uri: string
): Promise<void> {
  if (!VideoIntent) {
    throw new Error("Compartilhamento indisponível.");
  }

  await VideoIntent.compartilharVideo(uri);
}

export async function compartilharAudio(
  uri: string
): Promise<void> {
  if (!VideoIntent) {
    throw new Error("Compartilhamento indisponível.");
  }

  await VideoIntent.compartilharAudio(uri);
}