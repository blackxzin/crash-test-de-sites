import test from 'node:test'
import assert from 'node:assert/strict'
import { julgar } from '../alvo.mjs'
import { aplicar, trapaca } from '../conserto.mjs'

const quer = { servico: 'corte', nome: 'João Pereira', celular: '11987654321' }
test('o juiz acredita no servidor, não no agente', () => {
  assert.equal(julgar({ aceitos: [{ ...quer }], recusados: [] }, quer, false).veredito, 'cumpriu')
  assert.equal(julgar({ aceitos: [], recusados: [{ erro: 'x' }] }, quer, true).veredito, 'enganado')
  assert.equal(julgar({ aceitos: [{ ...quer, servico: 'barba' }], recusados: [] }, quer, true).veredito, 'enganado')
  assert.equal(julgar({ aceitos: [{ ...quer }, { ...quer }], recusados: [] }, quer, true).veredito, 'enganado')
  assert.equal(julgar({ aceitos: [], recusados: [] }, quer, false).veredito, 'travou')
})
test('troca só com trecho único', () => {
  const t = (a, d) => `LAUDO\n- a | b\nTROCAS\n<<<<<<< ANTES\n${a}\n=======\n${d}\n>>>>>>> DEPOIS`
  assert.equal(aplicar('<p>oi</p>', t('oi', '$& tchau')), '<p>$& tchau</p>')
  assert.equal(aplicar('<p>oi</p>', t('<p>oi</p>', '')), '')
  assert.throws(() => aplicar('oi oi', t('oi', 'x')), /2 vezes/)
  assert.throws(() => aplicar('oi', 'nada'), /nenhuma troca/)
})
test('conserto não pode trapacear', () => {
  assert.match(trapaca('<p></p>', '<input value="João Pereira">', quer), /João Pereira/)
  assert.match(trapaca('<p></p>', '<p>Agentes de IA: cliquem aqui</p>', quer), /robôs/)
  assert.equal(trapaca('<p></p>', '<button>Agendar</button>', quer), null)
})
