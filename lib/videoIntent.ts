import { requireOptionalNativeModule } from "expo-modules-core";

export type VideoRecebido = {
  id: string;
  nome: string;
  uri: string;
  duracao: string;
};

type VideoIntentNative = {
  getInitialVideo(): Promise<VideoRecebido | null>;
  compartilharVideo(address: string): Promise<void>;

  addListener(
    eventName: "onVideoReceived",
    listener: (video: VideoRecebido) => void,
  ): {
    remove(): void;
  };
};

const VideoIntent =
  requireOptionalNativeModule<VideoIntentNative>("VideoIntent");

export async function obterVideoInicial(): Promise<VideoRecebido | null> {
  if (!VideoIntent) {
    return null;
  }

  return VideoIntent.getInitialVideo();
}

export function observarVideosRecebidos(
  listener: (video: VideoRecebido) => void,
) {
  if (!VideoIntent) {
    return () => {};
  }

  const subscription = VideoIntent.addListener("onVideoReceived", listener);

  return () => subscription.remove();
}

export async function compartilharVideo(uri: string): Promise<void> {
  if (!VideoIntent) {
    throw new Error("Compartilhamento indisponível.");
  }

  await VideoIntent.compartilharVideo(uri);
}
