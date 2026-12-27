import http from 'node:http'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { ensaiar } from './ensaio.mjs'
import { MISSOES } from './missoes.mjs'

const PORTA = Number(process.env.PORT ?? 4500), aqui = import.meta.dirname
const FONTE = 'node_modules/@fontsource-variable'
const ARQUIVOS = { '/': 'tela.html', '/estrelas.js': 'estrelas.js', '/site.webp': 'site.webp', '/titulo.woff2': `${FONTE}/funnel-display/files/funnel-display-latin-wght-normal.woff2`, '/texto.woff2': `${FONTE}/funnel-sans/files/funnel-sans-latin-wght-normal.woff2` }
const TIPOS = { js: 'text/javascript', html: 'text/html; charset=utf-8', woff2: 'font/woff2', webp: 'image/webp' }
const telas = new Set(); let historico = [], ultimaTela = {}, rodando = false, novo = null

function evento (e) {
  if (e.tipo === 'tela') ultimaTela[e.agente] = e; else historico.push(e)
  for (const r of telas) r.write(`data: ${JSON.stringify(e)}\n\n`)
}
async function rodar () {
  rodando = true; historico = []; ultimaTela = {}; novo = null
  evento({ tipo: 'comeco' })
  try {
    const r = await ensaiar({ html: await readFile(join(aqui, 'site/index.html'), 'utf8'), missoes: MISSOES, evento })
    novo = r.html
    await mkdir(join(aqui, 'resultados'), { recursive: true })
    await writeFile(join(aqui, 'resultados/site-consertado.html'), r.html)
    await writeFile(join(aqui, 'resultados/ultimo.json'), JSON.stringify(r, (k, v) => k === 'foto' || k === 'html' ? undefined : v, 2))
  } catch (e) { console.error(e); evento({ tipo: 'erro', texto: 'O teste parou no meio. Tente de novo.' }) } finally { rodando = false }
}

http.createServer(async (req, res) => {
  const fim = (s, t = '', tipo = 'text/plain; charset=utf-8', extra = {}) => { res.writeHead(s, { 'content-type': tipo, 'cache-control': 'no-store', ...extra }); res.end(t) }
  try {
    if (![`127.0.0.1:${PORTA}`, `localhost:${PORTA}`].includes(req.headers.host)) return fim(403)
    if (req.method === 'POST') {
      if (req.headers.origin !== `http://${req.headers.host}` || req.url !== '/bater') return fim(403)
      if (rodando) return fim(409, 'já está rodando')
      rodar(); return fim(202)
    }
    if (req.url === '/eventos') {
      res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store' })
      telas.add(res); req.on('close', () => telas.delete(res))
      for (const e of [...historico, ...Object.values(ultimaTela)]) res.write(`data: ${JSON.stringify({ ...e, replay: true })}\n\n`)
      return
    }
    if (req.url === '/site-consertado.html') return novo ? fim(200, novo, TIPOS.html, { 'content-disposition': 'attachment; filename="site-consertado.html"' }) : fim(404)
    const arq = ARQUIVOS[req.url]
    return arq ? fim(200, await readFile(join(aqui, arq)), TIPOS[arq.split('.').at(-1)]) : fim(404)
  } catch (e) { console.error(e.message); if (!res.headersSent) fim(500) }
}).listen(PORTA, '127.0.0.1', () => console.log(`Crash test em http://localhost:${PORTA}`))
