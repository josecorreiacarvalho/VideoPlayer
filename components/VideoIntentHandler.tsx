import { useEffect, useRef } from "react";
import { useRouter, useRootNavigationState } from "expo-router";

import {
  obterVideoInicial,
  observarVideosRecebidos,
  VideoRecebido,
} from "../lib/videoIntent";

export default function VideoIntentHandler() {
  const router = useRouter();
  const navigationState = useRootNavigationState();
  const ultimoVideo = useRef("");
  const ultimoHorario = useRef(0);

  useEffect(() => {
    if (!navigationState?.key) {
      return;
    }

    let ativo = true;

    function abrirVideo(video: VideoRecebido) {
      if (!ativo || !video.uri) {
        return;
      }

      const agora = Date.now();

      if (
        ultimoVideo.current === video.uri &&
        agora - ultimoHorario.current < 1000
      ) {
        return;
      }

      ultimoVideo.current = video.uri;
      ultimoHorario.current = agora;

      router.replace({
        pathname: "/player",
        params: {
          id: video.id,
          nome: video.nome,
          uri: video.uri,
          duracao: video.duracao,
        },
      });
    }

    const remover = observarVideosRecebidos(abrirVideo);

    obterVideoInicial()
      .then((video) => {
        if (video) {
          abrirVideo(video);
        }
      })
      .catch(console.warn);

    return () => {
      ativo = false;
      remover();
    };
  }, [navigationState?.key, router]);

  return null;
}
