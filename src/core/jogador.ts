/**
 * Cadastro do jogador (nome pedido no primeiro "Jogar", para a entrega do brinde do
 * projeto). Regras puras: limpar e validar o nome e ler o que ficou salvo no navegador.
 */

export const NOME_MINIMO = 2;
export const NOME_MAXIMO = 60;

export type Aparelho = 'celular' | 'PC';

export interface Jogador {
  /** Id aleatório deste navegador: identifica a linha na planilha. */
  readonly id: string;
  readonly nome: string;
  /** Quando o nome foi informado (ISO 8601). */
  readonly primeiroAcesso: string;
  readonly aparelho: Aparelho;
  /** A planilha confirmou a gravação. Enquanto `false`, o envio é tentado de novo. */
  readonly enviado: boolean;
}

/** Tira caracteres de controle, junta espaços repetidos e corta no tamanho máximo. */
export function normalizarNome(bruto: string): string {
  return bruto
    .replace(/[\p{Cc}\p{Cf}]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, NOME_MAXIMO)
    .trim();
}

/** Pelo menos 2 caracteres e alguma letra (qualquer alfabeto). */
export function nomeValido(bruto: string): boolean {
  const nome = normalizarNome(bruto);
  return nome.length >= NOME_MINIMO && /\p{L}/u.test(nome);
}

/** Tela de toque conta como celular (inclui tablets); mouse e teclado, como PC. */
export function aparelhoPorToque(telaDeToque: boolean): Aparelho {
  return telaDeToque ? 'celular' : 'PC';
}

/** Lê o jogador salvo no navegador; qualquer coisa fora do formato vira `null`. */
export function lerJogador(bruto: unknown): Jogador | null {
  if (typeof bruto !== 'object' || bruto === null) return null;
  const d = bruto as Record<string, unknown>;
  if (typeof d.id !== 'string' || d.id.length < 8) return null;
  if (typeof d.nome !== 'string' || !nomeValido(d.nome)) return null;
  if (typeof d.primeiroAcesso !== 'string' || Number.isNaN(Date.parse(d.primeiroAcesso))) return null;
  if (d.aparelho !== 'celular' && d.aparelho !== 'PC') return null;
  return {
    id: d.id,
    nome: normalizarNome(d.nome),
    primeiroAcesso: d.primeiroAcesso,
    aparelho: d.aparelho,
    enviado: d.enviado === true,
  };
}
