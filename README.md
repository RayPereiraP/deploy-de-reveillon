# 🎆 Deploy de Réveillon

Um joguinho de fim de ano para devs, feito em **JavaScript puro**, sem framework e sem nenhuma biblioteca.

São **23:59 do dia 31 de dezembro** e o deploy precisa subir antes da virada. Você tem 60 segundos para pegar cafés e features, desviar dos bugs e dos incêndios em produção, e chegar inteiro à meia-noite. Se conseguir, ganha fogos de artifício. Se não, rollback. 😅

👩‍💻 **Autora:** Rayane Pereira

<p align="center">
  <img src="docs/menu.jpg" width="200" alt="Tela inicial" />
  <img src="docs/jogando.jpg" width="200" alt="Contagem regressiva" />
  <img src="docs/fogos.jpg" width="200" alt="Fogos na virada" />
  <img src="docs/vitoria.jpg" width="200" alt="Placar final" />
</p>

---

## 🎮 Como jogar

| Item | O que faz |
|------|-----------|
| ☕ Café | +10 pontos |
| 🚀 Feature | +25 pontos |
| ⭐ Elogio do cliente | +50 pontos (raro!) |
| 🐛 Bug | tira uma vida |
| 🔥 Incêndio em produção | tira uma vida e cai mais rápido |
| 🛡️ Code review | escudo por 6 segundos: os bugs não te acertam |
| 💾 Commit em dobro | pontos x2 por 6 segundos |

- Cada item bom seguido aumenta o **combo** (até x5). Tomar um bug zera o combo.
- O jogo **acelera** com o tempo: os itens caem mais rápido e aparecem mais bugs.
- Nos **últimos 10 segundos**, começa a contagem regressiva da virada.
- Chegando à meia-noite, cada vida que sobrou vale **+100 pontos**.
- No final você recebe um título, de "Júnior Sobrevivente" a "Lenda do Deploy". 🏆

**Controles:** ⬅️ ➡️ ou A / D no teclado · arraste o dedo na tela do celular · **P** ou **Esc** pausa

---

## ▶️ Como rodar

Não precisa instalar nada: **dê dois cliques no `index.html`** e o jogo abre no navegador.

### Publicar de graça no GitHub Pages

1. Suba o projeto em um repositório no GitHub.
2. Vá em **Settings → Pages**.
3. Em **Branch**, escolha `main` e a pasta `/ (root)`, e clique em **Save**.
4. Em alguns minutos o jogo fica no ar em `https://SEU-USUARIO.github.io/deploy-de-reveillon/`.

---

## 🛠️ O que tem por dentro

- **Canvas 2D** com loop de animação (`requestAnimationFrame`) e *delta time*, para o jogo rodar na mesma velocidade em qualquer tela
- **Sistema de partículas** próprio para os fogos de artifício e os textos de "+25"
- **Sons gerados na hora** com a Web Audio API (nenhum arquivo de áudio)
- **Detecção de colisão** entre retângulos, com margem para ser justa com o jogador
- **Sorteio com pesos** que muda com o tempo (curva de dificuldade)
- **Recorde salvo** no navegador com `localStorage`
- Controles por **teclado, mouse e toque**, e pausa automática ao trocar de aba
- Canvas nítido em telas de alta resolução (`devicePixelRatio`)
- **Testes automatizados** da lógica com o test runner nativo do Node (`node --test`), rodando no GitHub Actions

### Estrutura

```
deploy-de-reveillon/
├── index.html          # Página e telas (menu, pausa, fim de jogo)
├── css/style.css       # Visual
├── js/
│   ├── logic.js        # Regras do jogo, sem nada de tela (testável)
│   ├── game.js         # Loop, desenho no canvas, controles e telas
│   ├── fireworks.js    # Partículas: fogos, faíscas e textos
│   └── audio.js        # Efeitos sonoros com Web Audio API
├── tests/
│   └── logic.test.js   # Testes da lógica
└── .github/workflows/  # CI: roda os testes a cada push
```

A principal decisão foi **separar as regras do jogo (`logic.js`) do desenho na tela (`game.js`)**. Pontuação, combo, power-ups, dificuldade e colisão são funções puras, que dá para testar sem abrir o navegador.

### Testes

Com o [Node.js](https://nodejs.org) instalado:

```bash
node --test
```

---

## 🛣️ Ideias para próximas versões

- [ ] Ranking online com os amigos
- [ ] Novos itens (☁️ "deu certo na minha máquina", 📞 "reunião que podia ser um e-mail")
- [ ] Modo infinito depois da virada
- [ ] Trilha sonora

---

## 📄 Licença

MIT. Veja o arquivo [LICENSE](LICENSE).

Feito por **Rayane Pereira** · Feliz Ano Novo! 🥂
