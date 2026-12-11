import { afterEach, describe, expect, it, vi } from 'vitest';
import type { StorageBasico } from './armazenamentoProvas';
import { criarRegistroJogador } from './jogador';

function storageEmMemoria(): StorageBasico & { dados: Map<string, string> } {
  const dados = new Map<string, string>();
  return {
    dados,
    getItem: (k) => dados.get(k) ?? null,
    setItem: (k, v) => void dados.set(k, v),
  };
}

const URL_TESTE = 'https://exemplo.test/exec';

function respostaJson(corpo: unknown): Response {
  return new Response(JSON.stringify(corpo), { status: 200, headers: { 'Content-Type': 'application/json' } });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('cadastro do jogador', () => {
  it('sem jogador salvo, é a primeira vez; depois de registrar, não é mais (mesmo reabrindo)', () => {
    const storage = storageEmMemoria();
    const registro = criarRegistroJogador(URL_TESTE, storage, 'Jogadores');
    expect(registro.atual()).toBeNull();

    const jogador = registro.registrar('  Maria   Souza ', 'celular');

    expect(jogador.nome).toBe('Maria Souza');
    expect(jogador.enviado).toBe(false);
    expect(criarRegistroJogador(URL_TESTE, storage, 'Jogadores').atual()).toEqual(jogador);
  });

  it('envia id, nome, primeiro acesso, aparelho e aba, e marca como enviado quando a planilha confirma', async () => {
    const corpos: Record<string, unknown>[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (_url: string, init?: RequestInit) => {
        corpos.push(JSON.parse(String(init?.body)));
        return respostaJson({ ok: true });
      }),
    );
    const storage = storageEmMemoria();
    const registro = criarRegistroJogador(URL_TESTE, storage, 'Jogadores');
    const jogador = registro.registrar('Iara', 'PC');

    expect(await registro.enviarPendente()).toBe(true);
    expect(await registro.enviarPendente()).toBe(true);

    expect(corpos).toEqual([
      {
        tipo: 'jogador',
        id: jogador.id,
        nome: 'Iara',
        primeiroAcesso: jogador.primeiroAcesso,
        aparelho: 'PC',
        aba: 'Jogadores',
      },
    ]);
    expect(registro.atual()?.enviado).toBe(true);
  });

  it('sem rede ou com o script recusando, tenta de novo na próxima abertura com o mesmo id', async () => {
    const storage = storageEmMemoria();
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')));
    const primeiro = criarRegistroJogador(URL_TESTE, storage, 'Jogadores');
    const jogador = primeiro.registrar('Iara', 'celular');
    expect(await primeiro.enviarPendente()).toBe(false);

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(respostaJson({ ok: false, erro: 'Fase desconhecida' })));
    expect(await criarRegistroJogador(URL_TESTE, storage, 'Jogadores').enviarPendente()).toBe(false);

    const ids: string[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (_url: string, init?: RequestInit) => {
        ids.push(JSON.parse(String(init?.body)).id);
        return respostaJson({ ok: true });
      }),
    );
    expect(await criarRegistroJogador(URL_TESTE, storage, 'Jogadores').enviarPendente()).toBe(true);
    expect(ids).toEqual([jogador.id]);
  });

  it('com o localStorage bloqueado, o jogo segue com o jogador na memória da aba', () => {
    const quebrado: StorageBasico = {
      getItem: () => {
        throw new Error('SecurityError');
      },
      setItem: () => {
        throw new Error('SecurityError');
      },
    };
    const registro = criarRegistroJogador(URL_TESTE, quebrado, 'Jogadores');
    registro.registrar('Iara', 'PC');
    expect(registro.atual()?.nome).toBe('Iara');
  });
});
