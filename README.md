# Windows Portfolio

Simulação interativa do **Windows 7** (Aero) e **Windows XP** rodando no navegador. Inclui área de trabalho, barra de tarefas, menu iniciar e uma suíte de aplicativos clássicos — tudo 100% front-end, com persistência local e um pequeno backend serverless para o chat com IA.

## Stack

- **React 19** + **Vite 7**
- **Tailwind CSS 3**
- **Zustand** — estado global
- **Lucide React** — ícones
- **react-rnd** — janelas redimensionáveis/arrastáveis
- **Vercel Analytics** — métricas de acesso
- **Vercel Functions** (`api/`) — proxy seguro para o Gemini

## Aplicativos

| App | Descrição |
|-----|-----------|
| **Internet Explorer** | Navegador com iframe, histórico, favoritos |
| **Windows Live Messenger** | Chat com IA (Gemini) personificando Mr. Robot via `/api/chat` |
| **Windows Media Player** | Player WMP9 com visualizações |
| **Paint** | Editor com lápis, pincel, borracha (com preview) |
| **Calculadora** | Calculadora estilo Windows |
| **Terminal** | Prompt de comando simulado com histórico por setas |
| **Bloco de Notas** | Editor de texto simples com conteúdo persistido |
| **Explorador de Arquivos** | Gerenciador de arquivos estilo Windows |
| **Visualizador de PDF** | Leitor de PDF embutido com botão de download |
| **Jogos** | Xadrez (com pré-moves e IA), damas, campo minado, paciência |
| **Painel de Controle** | Troca de tema (Win7/XP), wallpapers |
| **Sobre Mim** | Portfólio profissional com currículo e logos locais |
| **Meus Projetos** | Galeria de projetos com screenshots reais |

## Recursos

- **Persistência local**: geometria das janelas, arquivos/bloco de notas, wallpaper, tema, volume e conversa do MSN ficam no `localStorage`.
- **Code splitting**: apps carregados sob demanda com `React.lazy` + `Suspense`.
- **SEO/OG**: meta tags Open Graph/Twitter, JSON-LD (`Person`), `robots.txt`, `sitemap.xml`, `og-image.png` e `llms.txt`.
- **Chat seguro**: a chave do Gemini fica apenas no servidor (`GEMINI_API_KEY`). O endpoint valida entrada, limita 15 req/min por IP e tem timeout de 20s.

## Easter Eggs

- **fsociety00.dat** no Terminal — senha: `leavemehere` → countdown para 19/07/2026

## Como rodar

```bash
npm install
npm run dev      # dev server em localhost:5173 (inclui /api/chat via middleware)
npm run build    # build de produção
npm run preview  # preview do build
npm run lint     # ESLint
npm test         # smoke tests da API (node --test)
```

Tema padrão: WinXP (alterna em Painel de Controle).

### Variável de ambiente

Crie um `.env` na raiz (ou configure no painel da Vercel):

```env
GEMINI_API_KEY=sua_chave_aqui
```

- Em produção (Vercel), `api/chat.js` é servido como função serverless e lê `GEMINI_API_KEY` do ambiente.
- Em desenvolvimento, o middleware do Vite em `vite.config.js` usa a mesma variável e também aceita `VITE_GEMINI_API_KEY` como fallback local.
- Sem a chave, o MSN Messenger responde com uma mensagem amigável em vez de quebrar a UI.

## Estrutura

```
api/
└── chat.js            # função serverless: proxy Gemini + rate limit
public/                # favicon, robots.txt, sitemap.xml, og-image.png, llms.txt
src/
├── assets/            # Ícones .ico, wallpapers, screenshots, logos tech, currículo
├── components/
│   ├── apps/          # Aplicativos (Browser, Paint, ChessTitans, FsocietyPage, etc.)
│   └── os/            # Sistema (Desktop, Taskbar, WindowFrame, BootSequence, etc.)
├── store/             # Zustand (useOSStore.js)
├── utils/             # Utilitários (sons WLM, lazyApps.js)
└── App.jsx
tests/
└── api-chat.test.js   # smoke tests do endpoint de chat
```

## Licença

MIT
