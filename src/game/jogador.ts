/**
 * Cadastro do jogador: o nome pedido no primeiro "Jogar" vai para a aba "Jogadores" da
 * planilha do Ranking (ADR 0008), para a entrega do brinde do projeto.
 *
 * - "Primeira vez" = este navegador ainda não tem um jogador salvo no localStorage.
 * - O jogador é salvo antes de enviar; se a rede falhar ou a planilha recusar, o envio é
 *   tentado de novo a cada abertura do jogo, até a planilha confirmar.
 * - Em localhost vai para a aba "Jogadores-Testes".
 * - A planilha só recebe: o script nunca devolve os nomes.
 */
import { CONFIG } from '../core/config';
import { lerJogador, normalizarNome, type Aparelho, type Jogador } from '../core/jogador';
import type { StorageBasico } from './armazenamentoProvas';
import { ambienteLocal } from './ranking';

const CHAVE_JOGADOR = 'revolta:jogador:v1';

export type AbaJogadores = 'Jogadores' | 'Jogadores-Testes';

export interface RegistroJogador {
  /** Jogador deste navegador, ou `null` se o nome ainda não foi pedido. */
  atual(): Jogador | null;
  /** Salva o jogador no navegador (o envio é feito por `enviarPendente`). */
  registrar(nome: string, aparelho: Aparelho): Jogador;
  /** Envia o jogador se a planilha ainda não confirmou. `true` quando está gravado. */
  enviarPendente(): Promise<boolean>;
}

function obterStoragePadrao(): StorageBasico | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

function novoId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

export function criarRegistroJogador(
  url: string = CONFIG.ranking.url,
  storage: StorageBasico | null = obterStoragePadrao(),
  aba: AbaJogadores = ambienteLocal() ? 'Jogadores-Testes' : 'Jogadores',
): RegistroJogador {
  /** Sem localStorage (bloqueado), o jogador vive só nesta aba aberta. */
  let emMemoria: Jogador | null = null;

  const ler = (): Jogador | null => {
    if (!storage) return emMemoria;
    try {
      const bruto = storage.getItem(CHAVE_JOGADOR);
      return bruto ? lerJogador(JSON.parse(bruto)) : emMemoria;
    } catch {
      return emMemoria;
    }
  };

  const salvar = (jogador: Jogador) => {
    emMemoria = jogador;
    try {
      storage?.setItem(CHAVE_JOGADOR, JSON.stringify(jogador));
    } catch {
      // Armazenamento cheio ou bloqueado: fica na memória desta aba.
    }
  };

  let enviando: Promise<boolean> | null = null;

  const enviar = async (): Promise<boolean> => {
    const jogador = ler();
    if (!jogador) return false;
    if (jogador.enviado) return true;
    if (!url) return false;

    const controle = new AbortController();
    const temporizador = setTimeout(() => controle.abort(), CONFIG.ranking.limiteEsperaMs);
    try {
      // text/plain evita o preflight de CORS, que o Apps Script não responde.
      const resposta = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          tipo: 'jogador',
          id: jogador.id,
          nome: jogador.nome,
          primeiroAcesso: jogador.primeiroAcesso,
          aparelho: jogador.aparelho,
          aba,
        }),
        signal: controle.signal,
      });
      if (!resposta.ok) return false;
      const corpo = (await resposta.json()) as { ok?: boolean };
      // Recusado (ex.: script antigo ainda publicado): tenta de novo na próxima abertura.
      if (corpo.ok !== true) return false;
      salvar({ ...jogador, enviado: true });
      return true;
    } catch {
      return false;
    } finally {
      clearTimeout(temporizador);
    }
  };

  return {
    atual: ler,

    registrar(nome, aparelho) {
      const jogador: Jogador = {
        id: novoId(),
        nome: normalizarNome(nome),
        primeiroAcesso: new Date().toISOString(),
        aparelho,
        enviado: false,
      };
      salvar(jogador);
      return jogador;
    },

    enviarPendente() {
      enviando ??= enviar().finally(() => {
        enviando = null;
      });
      return enviando;
    },
  };
}
