# Quarteto Fantástico — site da equipe

Site da equipe Quarteto Fantástico (SESI Apucarana — PR), modalidade Resgate da OBR.

**Endereço oficial:** https://quartetico-fantastico-site.vercel.app

O deploy é só pela Vercel (projeto `quartetico-fantastico-site`): todo merge na `main` atualiza o site sozinho, e cada PR ganha um link de prévia temporário para testes.

## Estrutura da página

1. **Hero**: fundo preto, robô 3D no meio e o nome da equipe atrás com as letras "vazando" por cima do robô. Ao rolar, o robô gira 180°.
2. **Quem nós somos**: foto, texto de apresentação e a faixa com o nome repetido.
3. **O que fazemos**: construção, programação, resgate e a pista da OBR.
4. **Onde competimos**: OBR e a trajetória da equipe.
5. **A equipe**: integrantes.
6. **Fotos**: galeria, ou o link do Instagram enquanto não houver fotos.
7. **Marketing**: a camisa oficial em 3D (gira arrastando; botões de frente, costas e manga), cores da marca, download do escudo e convite para apoiadores.
8. **Rodapé**: contato, com o degradê preto → azul da camisa.

## Como editar o conteúdo

Os textos, integrantes e fotos ficam em **`src/data/site.ts`**.

- **Fotos**: coloque o arquivo em `public/images/` e use `'./images/arquivo.jpg'` no campo `foto` (ou em `FOTO_EQUIPE` e `galeria`).
- **Camisa 3D**: o nome e o número das costas ficam em `CAMISA` (`src/data/site.ts`). O desenho da camisa está em `src/components/jerseyModel.ts`, e os patches (OBR e Colégio SESI) em `public/images/camisa/`.
- **Modelo 3D do robô**: a hero usa `public/models/robo.glb` (gerado por IA a partir da foto do robô). Se trocar o arquivo, revise `ROBOT_MODEL_FIX` em `src/data/site.ts`, que endireita o modelo no chão e o deixa de frente. Com `ROBOT_MODEL_URL = null` (ou se o .glb não carregar), volta o robô desenhado em código (`src/components/robotModel.ts`).

## Tecnologias

React, TypeScript, Vite, three.js (robô 3D) e lucide-react (ícones).

```bash
npm install
npm run dev      # desenvolvimento
npm run build    # build de produção (pasta dist)
```
