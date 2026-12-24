import { useEffect, useRef } from "react";
import { useRouter, useRootNavigationState } from "expo-router";

import {
  obterVideoInicial,
  observarVideosRecebidos,
  MidiaRecebida,
} from "../lib/videoIntent";

import { useAudio } from "../lib/audioPlayer";

export default function VideoIntentHandler() {
  const router = useRouter();
  const navigationState = useRootNavigationState();

  const { reproduzir, pausar } = useAudio();

  const audioRef = useRef({
    reproduzir,
    pausar,
  });

  const ultimaMidia = useRef("");
  const ultimoHorario = useRef(0);

  useEffect(() => {
    audioRef.current = {
      reproduzir,
      pausar,
    };
  }, [reproduzir, pausar]);

  useEffect(() => {
    if (!navigationState?.key) {
      return;
    }

    let ativo = true;

    function abrirMidia(midia: MidiaRecebida) {
      if (!ativo || !midia.uri) {
        return;
      }

      const agora = Date.now();

      if (
        ultimaMidia.current === midia.uri &&
        agora - ultimoHorario.current < 1000
      ) {
        return;
      }

      ultimaMidia.current = midia.uri;
      ultimoHorario.current = agora;

      if (midia.tipo === "audio") {
        const audio = {
          id: midia.id,
          nome: midia.nome,
          uri: midia.uri,
          duracao: Number(midia.duracao) || 0,
          criadoEm: Date.now(),
        };

        router.replace("/(tabs)/audios");

        audioRef.current.reproduzir(audio, [audio]);

        return;
      }

      audioRef.current.pausar();

      router.replace({
        pathname: "/player",
        params: {
          id: encodeURIComponent(midia.id),
          nome: midia.nome,
          uri: encodeURIComponent(midia.uri),
          duracao: midia.duracao,
        },
      });
    }

    const remover = observarVideosRecebidos(abrirMidia);

    obterVideoInicial()
      .then((midia) => {
        if (midia) {
          abrirMidia(midia);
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
