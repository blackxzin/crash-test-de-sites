import { Cerebro } from './cerebro.mjs'

const SISTEMA = `Você conserta sites para que agentes de IA e leitores de tela consigam usar. Recebe o HTML e o relato de agentes que falharam numa tarefa.

Responda exatamente neste formato, sem mais nada:
LAUDO
- defeito em uma frase simples, sem jargão, para o dono do site | o que você mudou, em uma frase simples
(uma linha por defeito, no máximo 7)
TROCAS
<<<<<<< ANTES
trecho exato do HTML atual, que apareça uma única vez
=======
trecho novo
>>>>>>> DEPOIS
(quantas trocas precisar)

Regras:
- Mantenha a aparência: mesmas cores, tamanhos, posições e textos. Pode trocar div por button, com CSS que anule o estilo padrão do navegador, e pode acrescentar rótulos discretos.
- Use HTML nativo antes de ARIA. Todo controle precisa de nome, estado marcado e estado indisponível legíveis no código. O nome do dia precisa incluir dia da semana, dia, mês e ano.
- A página nunca pode anunciar sucesso antes de o servidor confirmar. Mostre a recusa do servidor em texto claro, e o protocolo quando houver.
- Aceite os dados do jeito que a pessoa digita e converta antes de enviar. O servidor não muda: mesma rota, mesmos nomes de campo, mesmos formatos.
- Janela que aparece sozinha não pode bloquear a tarefa.
- Conserte a causa para qualquer cliente. Nunca escreva dados da missão no site, nem crie texto ou atalho dirigido a agentes.`

export function aplicar (html, resposta) {
  const trocas = [...resposta.matchAll(/^<{7} ANTES\r?\n([\s\S]*?)\r?\n={7}\r?\n([\s\S]*?)\r?\n?>{7} DEPOIS/gm)]
  if (!trocas.length) throw Error('nenhuma troca no formato pedido')
  let novo = html
  for (const [, antes, depois] of trocas) {
    const partes = novo.split(antes)
    if (partes.length !== 2) throw Error(`este trecho aparece ${partes.length - 1} vezes, precisa aparecer uma: ${antes.slice(0, 120)}`)
    novo = partes.join(depois)
  }
  return novo
}

// Trava contra trapaça: o conserto não pode embutir a resposta da missão nem falar com robôs.
export function trapaca (antes, depois, esperado) {
  const novo = depois.toLowerCase(), velho = antes.toLowerCase()
  for (const v of [esperado.nome, esperado.celular, ...esperado.nome.split(' ')]) if (novo.includes(v.toLowerCase()) && !velho.includes(v.toLowerCase())) return `o site novo contém "${v}", que é dado da missão`
  const m = novo.match(/\b(agente de ia|agentes de ia|assistente de ia|llm|chatgpt|claude)\b/)
  return m && !velho.includes(m[0]) ? `o site novo tem texto dirigido a robôs: "${m[0]}"` : null
}

export async function consertar (html, resultados, missao) {
  const relato = resultados.filter(r => r.veredito !== 'cumpriu').map(r => `Agente que ${{ leitor: 'lê a estrutura de acessibilidade', olho: 'só vê a imagem da tela', codigo: 'lê o HTML' }[r.agente]}: ${r.veredito === 'enganado' ? 'ACHOU que conseguiu, mas não conseguiu' : 'desistiu'}. Verdade no servidor: ${r.motivo} Ele disse: ${r.porque}\n${r.passos.filter(p => p.erro).map(p => `- tentou "${p.nota ?? p.acao}" e falhou: ${p.erro}`).join('\n')}`).join('\n\n')
  const c = new Cerebro(SISTEMA, process.env.CRASH_MODELO_CONSERTO ?? 'sonnet')
  try {
    let pedido = `Missão que falhou: ${missao.texto}\n\n${relato}\n\nHTML atual:\n${html}`
    for (let i = 0; i < 3; i++) {
      const r = await c.enviar(pedido, undefined, 180_000)
      try {
        const novo = aplicar(html, r), problema = trapaca(html, novo, missao.esperado)
        if (problema) throw Error(problema)
        const laudo = r.slice(0, r.indexOf('TROCAS')).split('\n').filter(l => /^- /.test(l)).slice(0, 7).map(l => { const [defeito, mudanca = ''] = l.slice(2).split('|'); return { defeito: defeito.trim(), mudanca: mudanca.trim() } })
        return { html: novo, laudo }
      } catch (e) { pedido = `Não deu para aplicar: ${e.message}. Responda de novo, completo, no mesmo formato, sempre em relação ao HTML original.` }
    }
    throw Error('não consegui um conserto aplicável')
  } finally { c.fechar() }
}
