import {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from "react";

import {
  useAudioPlayer,
  useAudioPlayerStatus,
  setAudioModeAsync,
} from "expo-audio";

import type { Audio } from "./biblioteca";

type AudioContextType = {
  atual: Audio | null;
  fila: Audio[];
  tocando: boolean;
  posicao: number;
  duracao: number;
  progresso: number;
  reproduzir: (audio: Audio, lista?: Audio[]) => void;
  alternarReproducao: () => void;
  pausar: () => void;
  proximo: () => void;
  anterior: () => void;
  buscar: (segundos: number) => Promise<void>;
  parar: () => Promise<void>;
  atualizarAudioRenomeado: (
    id: string,
    nome: string,
    uri?: string
  ) => void;
};

const AudioContext = createContext<AudioContextType | null>(
  null
);

export function AudioProvider({
  children,
}: {
  children: ReactNode;
}) {
  const player = useAudioPlayer(null);
  const status = useAudioPlayerStatus(player);

  const [atual, setAtual] = useState<Audio | null>(null);
  const [fila, setFila] = useState<Audio[]>([]);

  useEffect(() => {
    void setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: true,
      interruptionMode: "doNotMix",
    }).catch((erro) => {
      console.warn("Erro ao configurar áudio:", erro);
    });
  }, []);

  const posicao = status.currentTime || 0;
  const duracao = status.duration || atual?.duracao || 0;

  const progresso =
    duracao > 0
      ? Math.max(
          0,
          Math.min(100, (posicao / duracao) * 100)
        )
      : 0;

  function atualizarNotificacao(audio: Audio) {
    player.setActiveForLockScreen(
      true,
      {
        title: audio.nome,
        artist: "MediaPlayer",
      },
      {
        showSeekBackward: true,
        showSeekForward: true,
      }
    );
  }

  function atualizarAudioRenomeado(
    id: string,
    nome: string,
    uri?: string
  ) {
    setFila((lista) =>
      lista.map((audio) =>
        audio.id === id
          ? {
              ...audio,
              nome,
              uri: uri ?? audio.uri,
            }
          : audio
      )
    );

    if (atual?.id === id) {
      const atualizado: Audio = {
        ...atual,
        nome,
        uri: uri ?? atual.uri,
      };

      setAtual(atualizado);

      try {
        atualizarNotificacao(atualizado);
      } catch (erro) {
        console.warn(
          "Erro ao atualizar notificação:",
          erro
        );
      }
    }
  }

  function iniciarAudio(audio: Audio) {
    player.replace({ uri: audio.uri });

    setAtual(audio);

    atualizarNotificacao(audio);

    player.play();
  }

  function reproduzir(audio: Audio, lista?: Audio[]) {
    if (lista && lista.length > 0) {
      setFila(lista);
    } else if (
      !fila.some((item) => item.id === audio.id)
    ) {
      setFila([audio]);
    }

    if (atual?.id === audio.id) {
      if (player.playing) {
        player.pause();
      } else {
        atualizarNotificacao(audio);
        player.play();
      }

      return;
    }

    iniciarAudio(audio);
  }

  function alternarReproducao() {
    if (!atual) return;

    if (player.playing) {
      player.pause();
    } else {
      atualizarNotificacao(atual);
      player.play();
    }
  }

  function pausar() {
    player.pause();
  }

  function mudarFaixa(direcao: number) {
    if (!atual || fila.length === 0) return;

    const indice = fila.findIndex(
      (item) => item.id === atual.id
    );

    const novoIndice =
      (indice + direcao + fila.length) % fila.length;

    const audio = fila[novoIndice];

    if (!audio) return;

    iniciarAudio(audio);
  }

  function proximo() {
    mudarFaixa(1);
  }

  function anterior() {
    mudarFaixa(-1);
  }

  async function buscar(segundos: number) {
    if (!atual) return;

    const destino = Math.max(
      0,
      Math.min(duracao, segundos)
    );

    await player.seekTo(destino);
  }

  async function parar() {
    player.pause();

    player.setActiveForLockScreen(false);

    await player.seekTo(0);

    setAtual(null);
    setFila([]);
  }

  useEffect(() => {
    if (
      !status.didJustFinish ||
      !atual ||
      fila.length === 0
    ) {
      return;
    }

    const indice = fila.findIndex(
      (item) => item.id === atual.id
    );

    const seguinte = fila[indice + 1];

    if (seguinte) {
      player.replace({ uri: seguinte.uri });

      setAtual(seguinte);

      player.setActiveForLockScreen(
        true,
        {
          title: seguinte.nome,
          artist: "MediaPlayer",
        },
        {
          showSeekBackward: true,
          showSeekForward: true,
        }
      );

      player.play();
    }
  }, [
    status.didJustFinish,
    atual,
    fila,
    player,
  ]);

  return (
    <AudioContext.Provider
      value={{
        atual,
        fila,
        tocando: status.playing,
        posicao,
        duracao,
        progresso,
        reproduzir,
        alternarReproducao,
        pausar,
        proximo,
        anterior,
        buscar,
        parar,
        atualizarAudioRenomeado,
      }}
    >
      {children}
    </AudioContext.Provider>
  );
}

export function useAudio() {
  const contexto = useContext(AudioContext);

  if (!contexto) {
    throw new Error(
      "useAudio deve ser utilizado dentro de AudioProvider."
    );
  }

  return contexto;
}