# Crash test de sites

Três agentes de IA tentam cumprir uma missão num site. O sistema confere no servidor quem conseguiu mesmo, conserta o HTML e bate de novo.

> **Projeto experimental, ainda em possível desenvolvimento.** Hoje ele testa só a barbearia fictícia que vem junto, feita com defeitos de propósito.

![Tela inicial: três estrelas de partículas, uma para cada agente](docs/inicio.webp)

![As três estrelas fundidas enquanto a IA conserta o site](docs/conserto.webp)

## O que apareceu nos testes

| Etapa | Cumpriram a missão |
|---|---|
| Site original | 0 de 3 |
| Mesma missão, site consertado | 3 de 3 |
| Missão surpresa | 3 de 3 |

No site original, dois agentes disseram que tinham marcado o horário. A página mostrava "Obrigado!", mas o servidor tinha recusado.

## Rodar

Precisa de Node 22 ou mais novo e do Claude Code logado (`claude`).

```bash
npm install
npx playwright-core install chromium-headless-shell
npm start
```

Abra http://localhost:4500. Um ciclo completo leva pouco mais de um minuto e usa a sua conta do Claude.

## Como funciona

- `agentes.mjs`: três jeitos de enxergar a página. Leitor (estrutura de acessibilidade), Olho (só a imagem) e Código (HTML cru).
- `alvo.mjs`: serve o site e guarda o que o servidor aceitou. O juiz compara isso com a missão e ignora o que o agente diz.
- `conserto.mjs`: a IA recebe os relatos e o HTML e devolve trocas de trecho. É recusado o conserto que embute dados da missão ou fala com robôs.
- `ensaio.mjs`: o ciclo. No fim há uma missão surpresa, que o conserto nunca viu.
- `tela.html`, `servidor.mjs`: a tela ao vivo. `estrelas.js`: cada agente como uma estrela de partículas.

O último resultado fica em `resultados/`.

## Limites conhecidos

- Só um site, de uma página. Ainda não aceita o endereço de um site qualquer.
- Os três agentes usam o mesmo modelo de IA; o que muda é o jeito de enxergar.
- São poucas repetições: 3/3 é um bom sinal, não uma garantia.
