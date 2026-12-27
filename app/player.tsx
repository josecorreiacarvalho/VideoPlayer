import { useEffect, useMemo, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  BackHandler,
  Modal,
  ScrollView,
  StatusBar,
  useWindowDimensions,
  Platform,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useVideoPlayer, VideoView } from "expo-video";
import { useEvent } from "expo";
import * as Brightness from "expo-brightness";
import Ionicons from "@expo/vector-icons/Ionicons";

import { formatarDuracao } from "../lib/biblioteca";

import { ehFavorito, alternarFavorito } from "../lib/favoritos";

import {
  listarHistorico,
  registrarReproducao,
  salvarPosicao,
} from "../lib/historico";

import { compartilharVideo } from "../lib/videoIntent";
import { fonts, useTheme } from "../lib/theme";
import { useAudio } from "../lib/audioPlayer";

const OPCOES_PROPORCAO = [
  { valor: "contain", titulo: "Ajustar", descricao: "Exibir o vídeo inteiro" },
  { valor: "cover", titulo: "Preencher", descricao: "Ocupar a tela mantendo a proporção" },
  { valor: "fill", titulo: "Esticar", descricao: "Ocupar a tela sem manter a proporção" },
] as const;

type Proporcao = (typeof OPCOES_PROPORCAO)[number]["valor"];
type FaixaLegenda = ReturnType<typeof useVideoPlayer>["availableSubtitleTracks"][number];

function mesmaLegenda(a: FaixaLegenda | null, b: FaixaLegenda) {
  if (!a) return false;
  if (a.id && b.id) return a.id === b.id;
  return a.language === b.language && a.name === b.name && a.label === b.label;
}

function restaurarEndereco(valor: string) {
  if (/^(content|file)%3A/i.test(valor)) {
    return decodeURIComponent(valor);
  }

  return valor;
}

export default function PlayerScreen() {
  const router = useRouter();
  const { pausar } = useAudio();
  const pausarAudioRef = useRef(pausar);

  useEffect(() => {
    pausarAudioRef.current = pausar;
  }, [pausar]);
  const insets = useSafeAreaInsets();
  const { height: alturaTela, width: larguraTela } = useWindowDimensions();
  const horizontal = larguraTela > alturaTela;
  const margemTopo = Math.max(insets.top, horizontal ? 12 : 36);
  const margemEsquerda = Math.max(insets.left, horizontal ? 36 : 12);
  const margemDireita = Math.max(insets.right, horizontal ? 36 : 12);
  const margemBase = Math.max(insets.bottom, 12);
  const { colors, escuro } = useTheme();
  const styles = useMemo(() => criarEstilos(colors, escuro), [colors, escuro]);

  const params = useLocalSearchParams<{
    id: string;
    nome: string;
    uri: string;
    duracao: string;
  }>();

  const uri = restaurarEndereco(params.uri || "");
  const id = restaurarEndereco(params.id || uri);
  const nome = params.nome || "Vídeo";
  const duracao = Number(params.duracao) || 0;

  const videoRef = useRef<VideoView>(null);
  const barraRef = useRef(0);
  const ultimaPosicaoRef = useRef(0);

  const [emTelaCheia, setEmTelaCheia] = useState(false);
  const [controlesVisiveis, setControlesVisiveis] = useState(true);
  const [interacao, setInteracao] = useState(0);
  const [tempoArraste, setTempoArraste] = useState<number | null>(null);
  const arrastando = tempoArraste !== null;
  const [favorito, setFavorito] = useState(false);
  const [velocidade, setVelocidade] = useState(1);
  const [proporcao, setProporcao] = useState<Proporcao>("contain");
  const [menuProporcao, setMenuProporcao] = useState(false);
  const [menuLegendas, setMenuLegendas] = useState(false);
  const [faixasLegenda, setFaixasLegenda] = useState<FaixaLegenda[]>([]);
  const [legendaAtiva, setLegendaAtiva] = useState<FaixaLegenda | null>(null);
  const [posicao, setPosicao] = useState(0);
  const [total, setTotal] = useState(duracao);
  const [aviso, setAviso] = useState<string | null>(null);

  const player = useVideoPlayer(uri ? { uri } : null, (player) => {
    player.loop = false;
    player.timeUpdateEventInterval = 0.5;
  });

  const [indicador, setIndicador] = useState<{ tipo: "brilho" | "volume"; valor: number } | null>(null);
  const brilhoRef = useRef(0.5);
  const brilhoPronto = useRef(false);
  const brilhoOriginal = useRef(0.5);
  const brilhoAlterado = useRef(false);
  const filaBrilho = useRef<Promise<void>>(Promise.resolve());
  const timerIndicador = useRef<ReturnType<typeof setTimeout> | null>(null);
  const gesto = useRef({ y: 0, base: 0, moveu: false, ultimo: 0 });

  useEffect(() => {
    let ativo = true;
    Brightness.getBrightnessAsync().then((valor) => {
      if (!ativo) return;
      brilhoRef.current = valor;
      brilhoOriginal.current = valor;
      brilhoPronto.current = true;
    }).catch(() => {});
    return () => {
      ativo = false;
      brilhoPronto.current = false;
      if (timerIndicador.current) clearTimeout(timerIndicador.current);
      if (brilhoAlterado.current) {
        void filaBrilho.current.then(async () => {
          if (Platform.OS === "android") {
            await Brightness.restoreSystemBrightnessAsync();
          } else {
            await Brightness.setBrightnessAsync(brilhoOriginal.current);
          }
        }).catch(() => {});
      }
    };
  }, []);

  function iniciarGesto(tipo: "brilho" | "volume", y: number) {
    gesto.current = { y, base: tipo === "brilho" ? brilhoRef.current : player.volume, moveu: false, ultimo: 0 };
  }

  function moverGesto(tipo: "brilho" | "volume", y: number, finalizar = false) {
    const g = gesto.current;
    const delta = g.y - y;
    if (!g.moveu && Math.abs(delta) < 10) return;
    g.moveu = true;
    if (!finalizar && Date.now() - g.ultimo < 60) return;
    g.ultimo = Date.now();
    const valor = Math.max(tipo === "brilho" ? 0.03 : 0, Math.min(1, g.base + delta / 240));
    if (tipo === "brilho") {
      if (!brilhoPronto.current) return;
      brilhoRef.current = valor;
      brilhoAlterado.current = true;
      filaBrilho.current = filaBrilho.current.then(() => Brightness.setBrightnessAsync(valor)).catch(() => {});
    } else {
      player.volume = valor;
    }
    if (timerIndicador.current) clearTimeout(timerIndicador.current);
    setIndicador({ tipo, valor });
    timerIndicador.current = setTimeout(() => setIndicador(null), 1000);
  }

  const { isPlaying } = useEvent(player, "playingChange", {
    isPlaying: player.playing,
  });

  useEffect(() => {
    function atualizarLegendas() {
      setFaixasLegenda([...(player.availableSubtitleTracks ?? [])]);
      setLegendaAtiva(player.subtitleTrack ?? null);
    }

    const faixas = player.addListener(
      "availableSubtitleTracksChange",
      atualizarLegendas,
    );
    const carregamento = player.addListener("sourceLoad", ({ availableSubtitleTracks }) => {
      setFaixasLegenda(availableSubtitleTracks);
      setLegendaAtiva(player.subtitleTrack ?? null);
    });
    const selecao = player.addListener("subtitleTrackChange", ({ subtitleTrack }) => {
      setLegendaAtiva(subtitleTrack);
    });

    setMenuLegendas(false);
    atualizarLegendas();

    return () => {
      faixas.remove();
      carregamento.remove();
      selecao.remove();
    };
  }, [player]);

  function escolherLegenda(faixa: FaixaLegenda | null) {
    try {
      player.subtitleTrack = faixa;
      setLegendaAtiva(faixa);
      setMenuLegendas(false);
    } catch {
      setMenuLegendas(false);
      setAviso("Não foi possível alterar a legenda.");
    }
  }

  useEffect(() => {
    setControlesVisiveis(true);

    if (!emTelaCheia || !isPlaying || arrastando || menuProporcao || menuLegendas) return;

    const timer = setTimeout(() => {
      setControlesVisiveis(false);
    }, 3000);

    return () => clearTimeout(timer);
  }, [emTelaCheia, isPlaying, interacao, arrastando, menuProporcao, menuLegendas]);

  useEffect(() => {
    pausarAudioRef.current();
    let ativo = true;
    let iniciado = false;
    ultimaPosicaoRef.current = 0;

    async function iniciar() {
      if (iniciado || !uri || !ativo) return;

      iniciado = true;

      try {
        const historico = await listarHistorico();

        if (!ativo) return;

        const anterior = historico.find((item) => item.id === id);

        const tempoTotal = player.duration || duracao;

        const inicio =
          anterior && anterior.posicao < tempoTotal - 3 ? anterior.posicao : 0;

        player.currentTime = inicio;

        ultimaPosicaoRef.current = inicio;

        setPosicao(inicio);
        setTotal(tempoTotal);

        await registrarReproducao({
          id,
          nome,
          uri,
          posicao: inicio,
          duracao: tempoTotal,
        });

        if (!ativo) return;

        setFavorito(await ehFavorito(id));

        if (ativo) player.play();
      } catch {
        if (ativo) player.play();
      }
    }

    const status = player.addListener("statusChange", ({ status, error }) => {
      if (status === "readyToPlay") {
        void iniciar();
      }

      if (status === "error" && ativo) {
        setAviso(error?.message || "Não foi possível carregar o vídeo.");
      }
    });

    const tempo = player.addListener("timeUpdate", ({ currentTime }) => {
      ultimaPosicaoRef.current = currentTime;
      setPosicao(currentTime);
      setTotal(player.duration || duracao);
    });

    const intervalo = setInterval(() => {
      if (iniciado && id) {
        void salvarPosicao(id, ultimaPosicaoRef.current).catch(() => {});
      }
    }, 5000);

    if (player.status === "readyToPlay") {
      void iniciar();
    }

    return () => {
      ativo = false;

      status.remove();
      tempo.remove();

      clearInterval(intervalo);

      if (iniciado && id) {
        void salvarPosicao(id, ultimaPosicaoRef.current).catch(() => {});
      }
    };
  }, [player, id, nome, uri, duracao]);

  function voltar() {
    player.pause();

    if (router.canGoBack()) {
      router.back();
    } else {
      BackHandler.exitApp();
    }
  }

  function reproduzirPausar() {
    if (player.playing) {
      player.pause();
    } else {
      pausarAudioRef.current();
      player.play();
    }
  }

  function avancar(segundos: number) {
    player.currentTime = Math.max(
      0,
      Math.min(player.duration || total, player.currentTime + segundos),
    );
  }

  function alterarVelocidade() {
    const opcoes = [0.5, 0.75, 1, 1.25, 1.5, 2];

    const indice = opcoes.indexOf(velocidade);

    const proxima = opcoes[(indice + 1) % opcoes.length];

    player.playbackRate = proxima;

    setVelocidade(proxima);
  }

  async function compartilhar() {
    try {
      player.pause();
      await compartilharVideo(uri);
    } catch {
      setAviso("Não foi possível compartilhar este vídeo.");
    }
  }

  async function marcarFavorito() {
    try {
      setFavorito(await alternarFavorito(id));
    } catch {}
  }

  function telaCheia() {
    setEmTelaCheia(true);
  }

  useEffect(() => {
    if (!emTelaCheia) return;
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      setEmTelaCheia(false);
      return true;
    });
    return () => subscription.remove();
  }, [emTelaCheia]);

  async function janelaFlutuante() {
    try {
      if (!videoRef.current) {
        setAviso("Reprodutor indisponível.");
        return;
      }

      await videoRef.current.startPictureInPicture();
    } catch (erro) {
      setAviso(`Não foi possível abrir a janela flutuante: ${String(erro)}`);
    }
  }

  function tempoNaBarra(x: number) {
    if (barraRef.current <= 0 || total <= 0) return null;
    return Math.max(0, Math.min(1, x / barraRef.current)) * total;
  }

  function finalizarArraste(x: number) {
    const tempo = tempoNaBarra(x);

    try {
      if (tempo !== null && player.status === "readyToPlay") {
        player.currentTime = tempo;
        ultimaPosicaoRef.current = tempo;
        setPosicao(tempo);
      }
    } finally {
      setTempoArraste(null);
    }
  }

  const posicaoExibida = tempoArraste ?? posicao;
  const progresso =
    total > 0 ? Math.min(100, Math.max(0, (posicaoExibida / total) * 100)) : 0;
  const progressoPercentual = `${progresso}%` as `${number}%`;

  return (
    <View
      style={[
        styles.container,
        {
          paddingTop: emTelaCheia ? margemTopo : insets.top + 10,
          paddingBottom: emTelaCheia ? margemBase : insets.bottom + 12,
          paddingLeft: emTelaCheia ? margemEsquerda : 12,
          paddingRight: emTelaCheia ? margemDireita : 12,
          gap: emTelaCheia ? 0 : 12,
          backgroundColor: emTelaCheia ? "#000000" : colors.background,
        },
      ]}
    >
      <StatusBar hidden={emTelaCheia} barStyle={escuro || emTelaCheia ? "light-content" : "dark-content"} />
      <View style={[styles.header, emTelaCheia && { display: "none" }]}>
        <TouchableOpacity style={styles.iconButton} onPress={voltar}>
          <Ionicons name="arrow-back" size={26} color={colors.primary} />
        </TouchableOpacity>

        <Text style={styles.title}>MediaPlayer</Text>

        <View style={styles.headerActions}>
          <TouchableOpacity
            style={styles.iconButton}
            onPress={compartilhar}
            accessibilityLabel="Compartilhar vídeo"
          >
            <Ionicons name="share-social-outline" size={25} color={colors.primary} />
          </TouchableOpacity>

          <TouchableOpacity style={styles.iconButton} onPress={marcarFavorito}>
            <Ionicons
              name={favorito ? "star" : "star-outline"}
              size={26}
              color={favorito ? "#FBBF24" : colors.primary}
            />
          </TouchableOpacity>
        </View>
      </View>

      <View style={[styles.videoContainer, emTelaCheia && { borderRadius: 0 }]}>
        <VideoView
          ref={videoRef}
          player={player}
          style={styles.video}
          contentFit={proporcao}
          nativeControls={false}
          fullscreenOptions={{ enable: false }}
          surfaceType="textureView"
          allowsPictureInPicture
        />
        <View style={[StyleSheet.absoluteFill, { flexDirection: "row" }]}>
          {(["brilho", "volume"] as const).map((tipo) => (
            <View
              key={tipo}
              style={{ flex: 1 }}
              onStartShouldSetResponder={() => true}
              onResponderGrant={(event) => iniciarGesto(tipo, event.nativeEvent.pageY)}
              onResponderMove={(event) => moverGesto(tipo, event.nativeEvent.pageY)}
              onResponderRelease={(event) => {
                moverGesto(tipo, event.nativeEvent.pageY, true);
                if (!gesto.current.moveu && emTelaCheia) setInteracao((atual) => atual + 1);
              }}
            />
          ))}
        </View>
        {indicador && (
          <View pointerEvents="none" style={[StyleSheet.absoluteFill, { alignItems: "center", justifyContent: "center" }]}>
            <View style={{ backgroundColor: "rgba(0,0,0,0.75)", borderRadius: 18, padding: 16, alignItems: "center", gap: 8 }}>
              <Ionicons name={indicador.tipo === "brilho" ? "sunny-outline" : "volume-high-outline"} size={32} color="#FFFFFF" />
              <Text style={{ color: "#FFFFFF", fontFamily: fonts.semibold }}>{Math.round(indicador.valor * 100)}%</Text>
            </View>
          </View>
        )}
        {emTelaCheia && controlesVisiveis && (
          <TouchableOpacity
            style={[styles.fullscreenBack, { top: 8 }]}
            onPress={() => setEmTelaCheia(false)}
            accessibilityLabel="Sair da tela cheia"
          >
            <Ionicons name="arrow-back" size={26} color="#FFFFFF" />
          </TouchableOpacity>
        )}
      </View>

      <View
        style={[
          styles.card,
          emTelaCheia && styles.fullscreenControls,
          emTelaCheia && { bottom: margemBase, left: margemEsquerda, right: margemDireita },
          emTelaCheia && !controlesVisiveis && { display: "none" },
        ]}
        onTouchStart={() => {
          if (emTelaCheia) setInteracao((atual) => atual + 1);
        }}
      >
        {!emTelaCheia && (
          <Text style={styles.videoName} numberOfLines={2}>
            {nome}
          </Text>
        )}

        <View
          style={styles.progressArea}
          onLayout={(event) => {
            barraRef.current = event.nativeEvent.layout.width;
          }}
          onStartShouldSetResponder={() =>
            total > 0 && barraRef.current > 0 && player.status === "readyToPlay"
          }
          onResponderGrant={(event) => {
            setTempoArraste(tempoNaBarra(event.nativeEvent.locationX));
          }}
          onResponderMove={(event) => {
            setTempoArraste(tempoNaBarra(event.nativeEvent.locationX));
          }}
          onResponderRelease={(event) => {
            finalizarArraste(event.nativeEvent.locationX);
          }}
          onResponderTerminate={() => setTempoArraste(null)}
        >
          <View pointerEvents="none" style={styles.progressVisual}>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: progressoPercentual }]} />
            </View>
            <View style={[styles.progressThumb, { left: progressoPercentual }]} />
          </View>
        </View>

        <View style={styles.times}>
          <Text style={[styles.time, emTelaCheia && styles.fullscreenTime]}>
            {formatarDuracao(posicaoExibida)}
          </Text>
          <Text style={[styles.time, emTelaCheia && styles.fullscreenTime]}>
            {formatarDuracao(total)}
          </Text>
        </View>

        <View style={[styles.controls, emTelaCheia && { justifyContent: "space-around", gap: 0, transform: [{ translateY: 0 }] }]}>
          <TouchableOpacity
            style={styles.seekButton}
            onPress={() => avancar(-5)}
          >
            <Ionicons name="play-back-outline" size={32} color={emTelaCheia ? "#FFFFFF" : colors.primary} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.playButton}
            onPress={reproduzirPausar}
          >
            <Ionicons
              name={isPlaying ? "pause" : "play"}
              size={26}
              color={emTelaCheia ? "#FFFFFF" : colors.primary}
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.seekButton}
            onPress={() => avancar(5)}
          >
            <Ionicons name="play-forward-outline" size={32} color={emTelaCheia ? "#FFFFFF" : colors.primary} />
          </TouchableOpacity>
        {emTelaCheia && (
          <TouchableOpacity
            style={styles.playButton}
            onPress={() => setMenuProporcao(true)}
            accessibilityRole="button"
            accessibilityLabel="Proporção da tela"
          >
            <Ionicons name="scan-outline" size={26} color="#FFFFFF" />
          </TouchableOpacity>
        )}
        {emTelaCheia && faixasLegenda.length > 0 && (
          <TouchableOpacity
            style={styles.playButton}
            onPress={() => setMenuLegendas(true)}
            accessibilityRole="button"
            accessibilityLabel="Legendas"
          >
            <Ionicons
              name={legendaAtiva ? "chatbox-ellipses" : "chatbox-ellipses-outline"}
              size={26}
              color={legendaAtiva ? colors.primary : "#FFFFFF"}
            />
          </TouchableOpacity>
        )}
        {emTelaCheia && (
          <TouchableOpacity style={styles.playButton} onPress={() => setEmTelaCheia(false)} accessibilityLabel="Sair da tela cheia">
            <Ionicons name="contract-outline" size={26} color="#FFFFFF" />
          </TouchableOpacity>
        )}
        </View>
        {!emTelaCheia && (
        <View style={styles.tools}>
          <TouchableOpacity style={styles.tool} onPress={alterarVelocidade}>
            <Ionicons
              name="speedometer-outline"
              size={25}
              color={colors.primary}
              style={{ transform: [{ translateY: 5 }] }}
            />

            <Text style={styles.controlText}>{velocidade}x</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.tool} onPress={janelaFlutuante}>
            <Ionicons
              name="browsers-outline"
              size={25}
              color={colors.primary}
              style={{ transform: [{ translateY: 5 }] }}
            />

            <Text style={styles.controlText}>Flutuante</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.tool}
            onPress={() => setMenuProporcao(true)}
            accessibilityRole="button"
            accessibilityLabel="Proporção da tela"
          >
            <Ionicons
              name="scan-outline"
              size={25}
              color={colors.primary}
              style={{ transform: [{ translateY: 5 }] }}
            />
            <Text style={styles.controlText}>Proporção</Text>
          </TouchableOpacity>

          {faixasLegenda.length > 0 && (
            <TouchableOpacity
              style={styles.tool}
              onPress={() => setMenuLegendas(true)}
              accessibilityRole="button"
              accessibilityLabel="Legendas"
            >
              <Ionicons
                name={legendaAtiva ? "chatbox-ellipses" : "chatbox-ellipses-outline"}
                size={25}
                color={colors.primary}
                style={{ transform: [{ translateY: 5 }] }}
              />
              <Text style={styles.controlText}>Legendas</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity style={styles.tool} onPress={emTelaCheia ? () => setEmTelaCheia(false) : telaCheia}>
            <Ionicons
              name={emTelaCheia ? "contract-outline" : "expand-outline"}
              size={25}
              color={colors.primary}
              style={{ transform: [{ translateY: 5 }] }}
            />

            <Text style={styles.controlText}>{emTelaCheia ? "Sair da tela cheia" : "Tela cheia"}</Text>
          </TouchableOpacity>
        </View>
        )}
      </View>
      <Modal
        visible={menuProporcao}
        transparent
        animationType="fade"
        onRequestClose={() => setMenuProporcao(false)}
      >
        <View style={styles.alertOverlay}>
          <View style={[styles.alertCard, styles.proportionCard]}>
            <Text style={[styles.alertTitle, { textAlign: "center" }]}>
              Proporção da tela
            </Text>

            {OPCOES_PROPORCAO.map((opcao) => {
              const selecionada = proporcao === opcao.valor;

              return (
                <TouchableOpacity
                  key={opcao.valor}
                  style={styles.proportionOption}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: selecionada }}
                  onPress={() => {
                    setProporcao(opcao.valor);
                    setMenuProporcao(false);
                  }}
                >
                  <View style={styles.proportionInfo}>
                    <Text style={styles.proportionTitle}>{opcao.titulo}</Text>
                    <Text style={styles.proportionDescription}>
                      {opcao.descricao}
                    </Text>
                  </View>
                  <Ionicons
                    name={selecionada ? "checkmark-circle" : "ellipse-outline"}
                    size={22}
                    color={selecionada ? colors.primary : colors.muted}
                  />
                </TouchableOpacity>
              );
            })}

            <TouchableOpacity
              style={styles.proportionCancel}
              onPress={() => setMenuProporcao(false)}
            >
              <Text style={styles.proportionTitle}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
      <Modal
        visible={menuLegendas}
        transparent
        animationType="fade"
        onRequestClose={() => setMenuLegendas(false)}
      >
        <View style={styles.alertOverlay}>
          <View style={[styles.alertCard, styles.proportionCard]}>
            <Text style={[styles.alertTitle, { textAlign: "center" }]}>
              Legendas
            </Text>

            <ScrollView
              style={{ flexGrow: 0, maxHeight: Math.max(72, Math.min(280, alturaTela - 190)) }}
              showsVerticalScrollIndicator={false}
            >
              <TouchableOpacity
                style={styles.proportionOption}
                accessibilityRole="radio"
                accessibilityState={{ selected: legendaAtiva === null }}
                onPress={() => escolherLegenda(null)}
              >
                <Text style={styles.proportionTitle}>Desativadas</Text>
                <Ionicons
                  name={legendaAtiva === null ? "checkmark-circle" : "ellipse-outline"}
                  size={22}
                  color={legendaAtiva === null ? colors.primary : colors.muted}
                />
              </TouchableOpacity>

              {faixasLegenda.map((faixa, indice) => {
                const selecionada = mesmaLegenda(legendaAtiva, faixa);
                const titulo = faixa.label || faixa.name || faixa.language || `Legenda ${indice + 1}`;

                return (
                  <TouchableOpacity
                    key={`${faixa.id ?? faixa.language}-${indice}`}
                    style={styles.proportionOption}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: selecionada }}
                    onPress={() => escolherLegenda(faixa)}
                  >
                    <View style={styles.proportionInfo}>
                      <Text style={styles.proportionTitle} numberOfLines={2}>
                        {titulo}
                      </Text>
                      {!!faixa.name && faixa.name !== titulo && (
                        <Text style={styles.proportionDescription} numberOfLines={1}>
                          {faixa.name}
                        </Text>
                      )}
                    </View>
                    <Ionicons
                      name={selecionada ? "checkmark-circle" : "ellipse-outline"}
                      size={22}
                      color={selecionada ? colors.primary : colors.muted}
                    />
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <TouchableOpacity
              style={styles.proportionCancel}
              onPress={() => setMenuLegendas(false)}
            >
              <Text style={styles.proportionTitle}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
      <Modal
        visible={aviso !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setAviso(null)}
      >
        <View style={styles.alertOverlay}>
          <View style={styles.alertCard}>
            <Ionicons name="alert-circle-outline" size={42} color={colors.primary} />

            <Text style={styles.alertTitle}>MediaPlayer</Text>

            <Text style={styles.alertMessage}>{aviso}</Text>

            <TouchableOpacity
              style={styles.alertButton}
              onPress={() => setAviso(null)}
            >
              <Text style={styles.alertButtonText}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function criarEstilos(colors: ReturnType<typeof useTheme>["colors"], escuro: boolean) {
  return StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: 12,
    gap: 12,
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    height: 48,
  },

  title: {
    fontFamily: fonts.semibold,
    fontSize: 19,
    color: colors.text,
  },

  iconButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },

  fullscreenControls: {
    backgroundColor: "transparent",
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderTopColor: "rgba(255,255,255,0.15)",
    borderBottomColor: "rgba(255,255,255,0.15)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.15)",
    borderRadius: 22,
    paddingVertical: 6,
    position: "absolute",
    left: 12,
    right: 12,
    zIndex: 10,
    elevation: 10,
  },

  fullscreenBack: {
    position: "absolute",
    left: 14,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(0, 0, 0, 0.55)",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 10,
    elevation: 10,
  },

  videoContainer: {
    flex: 1,
    backgroundColor: "#000000",
    borderRadius: 20,
    overflow: "hidden",
  },

  video: {
    width: "100%",
    height: "100%",
  },

  card: {
    backgroundColor: colors.card,
    borderRadius: 22,
    borderWidth: 1,
    borderTopWidth: 2,
    borderBottomWidth: 4,
    borderTopColor: escuro ? "#475569" : "#FFFFFF",
    borderBottomColor: escuro ? "#020617" : "#94A3B8",
    borderColor: colors.border,
    padding: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    gap: 0,
  },

  videoName: {
    fontFamily: fonts.semibold,
    fontSize: 14,
    color: colors.text,
    textAlign: "center",
  },

  progressArea: {
    height: 24,
    justifyContent: "center",
  },

  progressVisual: {
    height: 20,
    justifyContent: "center",
  },

  progressThumb: {
    position: "absolute",
    top: 4,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.primary,
    transform: [{ translateX: -6 }],
  },

  fullscreenTime: {
    color: "#FFFFFF",
  },

  progressTrack: {
    height: 6,
    backgroundColor: colors.border,
    borderRadius: 8,
    overflow: "hidden",
  },

  progressFill: {
    height: "100%",
    backgroundColor: colors.primary,
    borderRadius: 8,
  },

  times: {
    flexDirection: "row",
    justifyContent: "space-between",
  },

  time: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.muted,
  },

  controls: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 34,
    paddingVertical: 0,
    transform: [{ translateY: -5 }],
  },

  alertOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.60)",
    justifyContent: "center",
    alignItems: "center",
    padding: 28,
  },

  alertCard: {
    width: "100%",
    maxWidth: 340,
    backgroundColor: colors.card,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 24,
    alignItems: "center",
    gap: 14,
  },

  proportionCard: {
    padding: 16,
    gap: 4,
    alignItems: "stretch",
  },

  proportionOption: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    minHeight: 48,
    paddingVertical: 4,
    paddingHorizontal: 4,
  },

  proportionInfo: {
    flex: 1,
    minWidth: 0,
  },

  proportionTitle: {
    fontFamily: fonts.semibold,
    fontSize: 14,
    color: colors.text,
  },

  proportionDescription: {
    fontFamily: fonts.regular,
    fontSize: 11,
    color: colors.muted,
  },

  proportionCancel: {
    minHeight: 40,
    alignItems: "center",
    justifyContent: "center",
  },

  alertTitle: {
    fontFamily: fonts.semibold,
    fontSize: 20,
    color: colors.text,
  },

  alertMessage: {
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.muted,
    textAlign: "center",
  },

  alertButton: {
    backgroundColor: colors.primary,
    borderRadius: 14,
    paddingVertical: 12,
    width: "100%",
    alignItems: "center",
    marginTop: 6,
  },

  alertButtonText: {
    fontFamily: fonts.semibold,
    fontSize: 15,
    color: "#FFFFFF",
  },

  seekButton: {
    alignItems: "center",
    gap: 4,
  },

  playButton: {
    width: 44,
    height: 44,
    borderRadius: 32,
    backgroundColor: "transparent",
    alignItems: "center",
    justifyContent: "center",
  },

  controlText: {
    fontFamily: fonts.medium,
    fontSize: 11,
    color: colors.muted,
  },

  tools: {
    flexDirection: "row",
    justifyContent: "space-around",
    borderTopWidth: 1,
    borderTopColor: colors.divider,
    paddingTop: 6,
  },

  tool: {
    alignItems: "center",
    gap: 4,
  },

  headerActions: {
    flexDirection: "row",
    alignItems: "center",
  },
});
}
