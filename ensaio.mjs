// O ciclo completo: bate, conserta, bate de novo e prova com uma missão surpresa.
import { chromium } from 'playwright-core'
import { AGENTES, TELA, bater } from './agentes.mjs'
import { consertar } from './conserto.mjs'
import { abrirAlvo } from './alvo.mjs'

async function comparar (navegador, a, b) {
  const p = await navegador.newPage({ viewport: TELA }), fotos = []
  try {
    for (const html of [a, b]) { const alvo = await abrirAlvo(html); await p.goto(alvo.url); await p.waitForTimeout(500); fotos.push((await p.screenshot({ type: 'jpeg', quality: 85 })).toString('base64')); await p.goto('about:blank'); alvo.fechar() }
    const mudou = await p.evaluate(async fs => {
      const [x, y] = await Promise.all(fs.map(async f => { const i = await createImageBitmap(await (await fetch('data:image/jpeg;base64,' + f)).blob()), c = new OffscreenCanvas(i.width, i.height).getContext('2d'); c.drawImage(i, 0, 0); return c.getImageData(0, 0, i.width, i.height).data }))
      let n = 0; for (let i = 0; i < x.length; i += 4) if (Math.abs(x[i] - y[i]) + Math.abs(x[i + 1] - y[i + 1]) + Math.abs(x[i + 2] - y[i + 2]) > 60) n++
      return n / (x.length / 4)
    }, fotos)
    return { antes: fotos[0], depois: fotos[1], mudou }
  } finally { await p.close() }
}

export async function ensaiar ({ html, missoes, evento = () => {} }) {
  const navegador = await chromium.launch(), t0 = Date.now()
  const rodada = async (fase, site, missao) => {
    evento({ tipo: 'fase', fase, missao: missao.texto })
    const r = await Promise.all(Object.keys(AGENTES).map(a => bater(navegador, a, site, missao, e => evento({ ...e, agente: a }))))
    evento({ tipo: 'placar', fase, cumpriram: r.filter(x => x.veredito === 'cumpriu').length, enganados: r.filter(x => x.veredito === 'enganado').length })
    return r
  }
  try {
    const primeira = await rodada('primeira', html, missoes.principal)
    let site = html, laudo = [], segunda = primeira
    for (let i = 0; i < 2 && segunda.some(r => r.veredito !== 'cumpriu'); i++) {
      evento({ tipo: 'fase', fase: 'conserto', missao: missoes.principal.texto })
      const c = await consertar(site, segunda, missoes.principal)
      site = c.html; laudo = [...laudo, ...c.laudo]
      evento({ tipo: 'laudo', laudo, ...await comparar(navegador, html, site) })
      segunda = await rodada('segunda', site, missoes.principal)
    }
    const surpresa = await rodada('surpresa', site, missoes.surpresa)
    const fim = { primeira, segunda, surpresa, laudo, html: site, segundos: Math.round((Date.now() - t0) / 1000) }
    evento({ tipo: 'fase', fase: 'fim', segundos: fim.segundos })
    return fim
  } finally { await navegador.close() }
}
