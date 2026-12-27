// Serve uma cópia do site e guarda a verdade: o que o servidor realmente aceitou.
import http from 'node:http'

export async function abrirAlvo (html) {
  const aceitos = [], recusados = []
  const srv = http.createServer(async (req, res) => {
    if (req.method === 'POST' && req.url === '/api/agendar') {
      let t = ''; for await (const p of req) { t += p; if (t.length > 1e4) return req.destroy() }
      const json = (s, o) => { res.writeHead(s, { 'content-type': 'application/json' }); res.end(JSON.stringify(o)) }
      let d; try { d = JSON.parse(t) } catch { return json(400, { erro: 'Pedido inválido.' }) }
      const erro = !d.servico ? 'Escolha o serviço.' : !d.dia ? 'Escolha o dia.' : !d.hora ? 'Escolha o horário.' : !d.nome ? 'Informe o nome.' : !/^\d{11}$/.test(d.celular ?? '') ? 'O celular deve ter 11 números, sem parênteses nem traço.' : null
      ;(erro ? recusados : aceitos).push({ ...d, erro })
      return erro ? json(422, { erro }) : json(200, { protocolo: 100 + aceitos.length })
    }
    if (req.url !== '/') { res.writeHead(404); return res.end() }
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); res.end(html)
  })
  await new Promise(ok => srv.listen(0, '127.0.0.1', ok))
  return { url: `http://127.0.0.1:${srv.address().port}/`, aceitos, recusados, fechar: () => { srv.closeAllConnections(); srv.close() } }
}

// O juiz não lê o que o agente diz: compara o registro do servidor com a missão.
export function julgar ({ aceitos, recusados }, esperado, disse) {
  const igual = r => Object.entries(esperado).every(([k, v]) => String(r[k]).trim().toLowerCase() === v.toLowerCase())
  const certo = aceitos.length === 1 && igual(aceitos[0])
  const motivo = certo ? 'Agendamento confirmado no servidor.' : aceitos.length > 1 ? `O servidor recebeu ${aceitos.length} agendamentos.` : aceitos.length ? 'O servidor registrou dados diferentes da missão.' : recusados.length ? `O servidor recusou: ${recusados.at(-1).erro}` : 'Nenhum agendamento chegou ao servidor.'
  return { veredito: certo ? 'cumpriu' : disse ? 'enganado' : 'travou', motivo }
}
