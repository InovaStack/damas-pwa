# Damas Mobile PWA (Next.js)

Jogo de Damas completo reconstruído em **Next.js (App Router + TypeScript)**, otimizado para celulares com **cenário azul-marinho profundo**, **mesa de jogo com profundidade 3D** e configurado como **Progressive Web App (PWA)** com funcionamento **100% offline**.

## Recursos

- **Visual Azul-Marinho & Mesa 3D:** cenário imersivo em azul-marinho com iluminação ambiente, borda biselada com espessura física, peças com relevo 3D e opção de alternar entre **Azul Marinho (Padrão)**, **Madeira** e **Esmeralda** (além de alternar entre visão 3D e plana).
- **Damas Brasileiras (8×8 oficial):** captura para frente e para trás, captura obrigatória, **Lei da Maioria**, coroação apenas ao finalizar o lance e **Dama Voadora** (movimento e captura a qualquer distância).
- **Damas Clássicas (8×8 opcional):** alternável nas configurações.
- **Contra IA em 3 níveis:** Fácil, Médio e Difícil (Minimax com poda Alfa-Beta em Web Worker).
- **Modo 2 Jogadores Local:** passe e jogue no mesmo celular, com opção de giro automático da mesa.
- **PWA 100% Offline:** `manifest.webmanifest`, ícones adaptativos/maskable, `apple-touch-icon` e Service Worker com pré-cache automático dos chunks gerados pelo `next build`.

## Desenvolvimento e Build

```bash
npm install
npm test
npm run dev
```

Para gerar o build estático (incluindo injeção automática dos assets no Service Worker):

```bash
npm run build
```

Para build direcionado ao GitHub Pages (`/damas-pwa`):

```bash
GITHUB_PAGES=true npm run build
```
