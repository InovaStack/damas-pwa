# Damas Mobile PWA

Jogo de Damas completo otimizado para celulares (Mobile-First) e configurado como **Progressive Web App (PWA)** com funcionamento **100% offline**.

## Recursos

- **Damas Brasileiras (8×8 oficial):** captura para frente e para trás, captura obrigatória, **Lei da Maioria**, coroação apenas ao finalizar o lance e **Dama Voadora** (movimento e captura a qualquer distância).
- **Damas Clássicas (8×8 opcional):** alternável nas configurações.
- **Contra IA em 3 níveis:** Fácil, Médio e Difícil (Minimax com poda Alfa-Beta em Web Worker, sem travar a interface).
- **Modo 2 Jogadores Local:** passe e jogue no mesmo celular, com opção de giro automático do tabuleiro.
- **Otimizado para Celulares:** layout em `100dvh` sem rolagem acidental, respeito a áreas seguras (`safe-area-inset`), barra de ações na zona do polegar, efeitos sonoros sintetizados (Web Audio API) e vibração tátil.
- **3 Temas Visuais:** Madeira Clássica, Esmeralda Clube e Grafite Noturno.
- **PWA Offline:** `manifest.webmanifest`, ícones adaptativos/maskable, `apple-touch-icon` e Service Worker com cache offline completo.

## Estrutura do Projeto

- `index.html` — Estrutura da interface mobile e metadados PWA
- `css/styles.css` — Layout responsivo mobile-first e temas
- `js/engine.js` — Motor completo de regras de Damas
- `js/ai.js` & `js/ai-worker.js` — Inteligência Artificial em Web Worker
- `js/sound.js` — Efeitos sonoros e feedback tátil
- `js/app.js` — Interface interativa, persistência e registro do Service Worker
- `manifest.webmanifest` & `sw.js` — Configuração PWA e cache offline
- `tests/engine.test.js` — Testes unitários do motor e IA

## Executar testes

```bash
npm test
```
