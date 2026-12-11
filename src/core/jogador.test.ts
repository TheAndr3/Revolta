import { describe, expect, it } from 'vitest';
import { aparelhoPorToque, lerJogador, NOME_MAXIMO, nomeValido, normalizarNome } from './jogador';

describe('nome do jogador', () => {
  it('junta espaços, tira controles e corta no máximo', () => {
    expect(normalizarNome('  Maria   da\tSilva \n')).toBe('Maria da Silva');
    expect(normalizarNome('Ana\u0000Clara')).toBe('Ana Clara');
    expect(normalizarNome('x'.repeat(NOME_MAXIMO + 10))).toHaveLength(NOME_MAXIMO);
  });

  it('aceita nomes com acento e recusa vazio, 1 letra ou só números', () => {
    expect(nomeValido('Iara')).toBe(true);
    expect(nomeValido('João Araújo')).toBe(true);
    expect(nomeValido('Lu')).toBe(true);
    expect(nomeValido('   ')).toBe(false);
    expect(nomeValido('A')).toBe(false);
    expect(nomeValido('123')).toBe(false);
  });

  it('tela de toque é celular; o resto é PC', () => {
    expect(aparelhoPorToque(true)).toBe('celular');
    expect(aparelhoPorToque(false)).toBe('PC');
  });
});

describe('jogador salvo no navegador', () => {
  const valido = {
    id: '3f1c2a9e-0000-4000-8000-000000000000',
    nome: 'Maria',
    primeiroAcesso: '2026-12-11T13:00:00.000Z',
    aparelho: 'celular',
    enviado: true,
  };

  it('lê o formato salvo', () => {
    expect(lerJogador(valido)).toEqual(valido);
    expect(lerJogador({ ...valido, enviado: undefined })?.enviado).toBe(false);
  });

  it('descarta dados corrompidos (o nome é pedido de novo)', () => {
    expect(lerJogador(null)).toBeNull();
    expect(lerJogador('Maria')).toBeNull();
    expect(lerJogador({ ...valido, id: 'curto' })).toBeNull();
    expect(lerJogador({ ...valido, nome: ' ' })).toBeNull();
    expect(lerJogador({ ...valido, primeiroAcesso: 'ontem' })).toBeNull();
    expect(lerJogador({ ...valido, aparelho: 'tablet' })).toBeNull();
  });
});
