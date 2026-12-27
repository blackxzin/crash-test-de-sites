// Cada agente é uma estrela de partículas. Canvas 2D: funciona mesmo sem placa de vídeo.
const COR = { olho: [255, 200, 92], leitor: [112, 208, 255], codigo: [255, 138, 196] }, BRASA = [255, 92, 70]
const { PI, sin, cos, sqrt, random, exp, min, max, abs } = Math
const sino = () => (random() + random() + random() - 1.5) / 1.5

const FORMAS = {
  // Íris com pálpebras: olha para onde a pessoa aponta.
  olho () {
    const p = []
    for (let f = 0; f < 110; f++) { const a = f / 110 * 2 * PI, ate = .56 + random() * .16; for (let i = 0; i < 6; i++) { const r = .27 + (ate - .27) * (i / 5) ** .85; p.push([cos(a + i * .025) * r, sin(a + i * .025) * r, (.72 - r) * .35, .55 + random() * .6]) } }
    for (let i = 0; i < 150; i++) { const a = random() * 2 * PI; const r = .27 + sino() * .022; p.push([cos(a) * r, sin(a) * r, .17, .5 + random() * .4]) }
    for (const s of [-1, 1]) for (let i = 0; i < 170; i++) { const x = -1.18 + i / 169 * 2.36; const b = s * .74 * (1 - (x / 1.18) ** 2) ** .8; p.push([x + sino() * .03, b * (1 + abs(sino()) * .22), sino() * .1, .2 + random() ** 3 * .9]) }
    return p
  },
  // Esfera de ondas: cada anel é uma linha de som.
  leitor () {
    const p = []
    for (let l = 0; l < 19; l++) { const y = -1 + (l + .5) / 19 * 2, r = sqrt(1 - y * y), n = Math.round(12 + r * 58); for (let i = 0; i < n; i++) { const a = i / n * 2 * PI; p.push([cos(a) * r * .86, y * .86, sin(a) * r * .86, .7 + random() * .5]) } }
    return p
  },
  // Cubos encaixados: a página como estrutura.
  codigo () {
    const p = [], c = [-1, 1].flatMap(x => [-1, 1].flatMap(y => [-1, 1].map(z => [x, y, z])))
    const aresta = (a, b, n, k) => { for (let i = 0; i < n; i++) { const t = i / (n - 1); p.push([0, 1, 2].map(j => a[j] + (b[j] - a[j]) * t).map(v => v + sino() * .02).concat(k * (.35 + random() * .75))) } }
    for (const [t, n] of [[.6, 34], [.36, 22], [.16, 9]]) c.forEach((a, i) => c.forEach((b, j) => { if (j > i && a.filter((v, k) => v !== b[k]).length === 1) aresta(a.map(v => v * t), b.map(v => v * t), n, 1) }))
    c.forEach(a => aresta(a.map(v => v * .16), a.map(v => v * .6), 15, .55))
    return p
  }
}
const RAIOS = { olho: [[1, 0, 1.9], [0, 1, 1.5]], leitor: [[0, 1, 1.75], [.87, .5, 1.4], [.87, -.5, 1.4]], codigo: [[.707, .707, 1.75], [.707, -.707, 1.75], [0, 1, 1.15], [1, 0, 1.15]] }

function brilho ([r, g, b]) {
  const c = document.createElement('canvas'); c.width = c.height = 48; const x = c.getContext('2d'), d = x.createRadialGradient(24, 24, 0, 24, 24, 24)
  d.addColorStop(0, '#fff'); d.addColorStop(.13, `rgba(${(r + 255) >> 1},${(g + 255) >> 1},${(b + 255) >> 1},.95)`); d.addColorStop(.3, `rgba(${r},${g},${b},.34)`); d.addColorStop(1, `rgba(${r},${g},${b},0)`)
  x.fillStyle = d; x.fillRect(0, 0, 48, 48); return c
}

// Estados de repouso: tamanho, espalhamento, luz, raios, quanto vira brasa.
const HUMOR = { calma: [1, 0, .8, .75, 0], atenta: [1, .02, 1, 1, 0], cumpriu: [.98, 0, 1.3, .8, 0], enganado: [1.12, .62, .8, .12, .75], travou: [.55, .06, .42, .1, .4], fundida: [.95, .1, .5, 1, 0] }

export function montar (tela, lugar) {
  const x = tela.getContext('2d'), calmo = matchMedia('(prefers-reduced-motion: reduce)'), brasa = brilho(BRASA), po = brilho([190, 205, 235])
  const ceu = Array.from({ length: 170 }, () => [random(), random(), .5 + random() ** 4 * 2, random() * 9, .3 + random()])
  let L = 0, A = 0, d = 1, mx = 0, my = 0, ultimo = 0, media = 16, fatia = 1
  const estrelas = Object.keys(FORMAS).map((id, n) => {
    const corpo = FORMAS[id](), pts = []
    for (const [px, py, pz, k] of corpo) pts.push([px, py, pz, k, 0])
    for (const [dx, dy, t] of RAIOS[id]) for (const s of [-1, 1]) for (let i = 0; i < 46; i++) { const f = (i / 45) ** 1.25; pts.push([dx * s * f * t, dy * s * f * t, 0, 1.25 * (1 - f) + .1, 1]) }
    for (let i = 0; i < 210; i++) pts.push([sino() * 1.5, sino() * 1.5, sino() * 1.5, .3 + random() * .4, 2])
    pts.forEach(p => { const a = random() * 2 * PI, b = random() * 2 - 1, r = sqrt(1 - b * b); p.push(random() * 7, .6 + random() * 2.6, cos(a) * r, sin(a) * r, b, Math.hypot(p[0], p[1], p[2]), random()) })
    pts.sort(() => random() - .5) // ao desenhar só uma parte, a forma continua inteira
    return { id, n, pts, luz: brilho(COR[id]), px: null, py: 0, pr: 0, vx: 0, vy: 0, vr: 0, h: [...HUMOR.calma], humor: 'calma', ondas: [], treme: 0, fala: 0, gx: 0, gy: 0 }
  })
  const medir = () => { d = min(devicePixelRatio || 1, 1.75); L = innerWidth; A = innerHeight; tela.width = L * d; tela.height = A * d }
  medir(); addEventListener('resize', medir)
  addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY }, { passive: true }); mx = L * .3; my = A * .5

  function desenhar (ms) {
    requestAnimationFrame(desenhar)
    if (ms - ultimo < 15) return
    const passou = ms - ultimo, dt = min(.034, passou / 1000), parado = calmo.matches, t = parado ? 3 : ms / 1000; ultimo = ms
    if (passou < 300) { media += (passou - media) * .04; fatia = min(1, max(.4, fatia + (media > 27 ? -.006 : media < 20 ? .003 : 0))) }
    x.setTransform(d, 0, 0, d, 0, 0); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.clearRect(0, 0, L, A); x.globalCompositeOperation = 'lighter'
    for (const [cx, cy, s, f, v] of ceu) { x.globalAlpha = .2 + .2 * sin(t * v + f); const y = ((cy * A - scrollY * .06 * s) % A + A) % A; x.drawImage(po, cx * L - s * 2, y - s * 2, s * 4, s * 4) }
    for (const e of estrelas) {
      const q = lugar(e.id)?.getBoundingClientRect(); if (!q?.width) continue
      const ax = q.left + q.width / 2, ay = q.top + scrollY + q.height / 2, ar = min(q.width, q.height) / 2 / 1.25
      if (e.px === null || parado) { e.px = ax; e.py = ay; e.pr = ar } else for (const [p, v, a] of [['px', 'vx', ax], ['py', 'vy', ay], ['pr', 'vr', ar]]) { e[v] += ((a - e[p]) * 46 - e[v] * 12) * dt; e[p] += e[v] * dt }
      const alvo = HUMOR[e.humor]; for (let i = 0; i < 5; i++) e.h[i] += (alvo[i] - e.h[i]) * (parado ? 1 : 1 - exp(-dt * 3.2))
      e.treme *= exp(-dt * 4); e.fala *= exp(-dt * 1.5); e.ondas = e.ondas.filter(o => (o.r += dt * 1.9) < 2.4)
      const cy = e.py - scrollY; if (cy < -e.pr * 2 || cy > A + e.pr * 2) continue
      const [tam, solto, luz, raios, quente] = e.h, R = e.pr * tam, tx = sin(t * 41 + e.n) * e.treme * R * .09
      let ry, rx
      if (e.id === 'olho') { e.gx += (max(-1, min(1, (mx - e.px) / 600)) - e.gx) * .06; e.gy += (max(-1, min(1, (my - cy) / 500)) - e.gy) * .06; ry = parado ? 0 : e.gx * .55 + sin(t * .5) * .08; rx = parado ? 0 : -e.gy * .4 } else if (e.id === 'leitor') { ry = t * .22; rx = .38 } else { ry = t * .34 + .6; rx = .5 + sin(t * .27) * .25 }
      const sy = sin(ry), cyy = cos(ry), sx = sin(rx), cx = cos(rx), n = (e.pts.length * fatia) | 0
      x.globalAlpha = min(1, .3 * luz + e.fala * .3); const m = R * (1.1 + e.fala * .5); x.drawImage(quente > .45 ? brasa : e.luz, e.px + tx - m, cy - m, m * 2, m * 2)
      for (let i = 0; i < n; i++) {
        const p = e.pts[i]; let [X, Y, Z, k, tipo, fase, vel, ex, ey, ez, raio, sorte] = p
        if (e.id === 'leitor' && !tipo) { const w = 1 + sin(Y * 9 - t * 3.4) * (.035 + e.fala * .16); X *= w; Z *= w }
        if (tipo === 1) { const c = raios * (1 + e.fala * .25); X *= c; Y *= c; k *= min(1.2, raios) }
        if (solto > .004) { const s = solto * (.25 + sorte * 1.5); X += ex * s; Y += ey * s; Z += ez * s }
        if (tipo !== 1) { const a = X * cyy + Z * sy, b = Z * cyy - X * sy; X = a; const c = Y * cx - b * sx; Z = Y * sx + b * cx; Y = c }
        const f = 1 / (1 - Z * .22); let pisca = .62 + .38 * sin(t * vel + fase)
        for (const o of e.ondas) pisca += o.f * exp(-((raio - o.r) ** 2) * 26)
        const s = (R * .0125 + 1.15) * (.7 + k * .55) * f * (1 + max(0, pisca - 1) * .3) * 2.1
        x.globalAlpha = min(1, max(0, pisca * k * luz * (.62 + Z * .34)))
        x.drawImage(sorte < quente ? brasa : e.luz, e.px + tx + X * R * f - s, cy + Y * R * f - s, s * 2, s * 2)
      }
    }
  }
  requestAnimationFrame(desenhar)
  const de = id => estrelas.find(e => e.id === id)
  return {
    humor (id, h) { const e = de(id); e.humor = h; if (h === 'cumpriu') { e.ondas.push({ r: 0, f: 2.6 }, { r: -.5, f: 1.6 }); e.fala = 1 } if (h === 'enganado') { e.ondas.push({ r: 0, f: 2.6 }); e.treme = 1.2 } if (h === 'travou') e.treme = .8 },
    falar (id, erro) { const e = de(id); e.fala = 1; e.ondas.push({ r: 0, f: 1.7 }); if (erro) e.treme = 1 }
  }
}
