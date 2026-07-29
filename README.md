# IEM Produções Organização

Sistema de organização interna para agência audiovisual — controle de clientes, demandas, cronogramas, eventos e financeiro com sincronização em tempo real via Firebase Firestore.

---

## 🚀 Funcionalidades

| Módulo | Funcionalidades |
|---|---|
| **Visão Geral** | Dashboard com KPIs, gráficos, prioridades do dia |
| **Meu Dia** | Tarefas do dia organizadas por categoria, progresso, marcar concluído |
| **Demandas** | Kanban drag-and-drop (9 colunas), lista, filtros avançados |
| **Clientes** | CRUD completo, perfil individual, histórico financeiro e demandas |
| **Cronogramas** | Calendário mensal de publicações por cliente |
| **Calendário** | Visão mensal com tarefas, pagamentos e eventos |
| **Eventos** | Casamentos, captações, checklists, alertas de proximidade |
| **Financeiro** | Receitas, despesas, recorrências, marcação de pagamento |
| **Relatórios** | Gráficos, tabelas, exportação CSV |
| **Configurações** | PIN, equipe, antecedências, dados de demo |

---

## Pré-requisitos

- Node.js 18+
- npm
- Conta no Firebase (gratuita)

---

## Configuração do Firebase

### 1. Criar projeto

1. Acesse https://console.firebase.google.com
2. Clique em **Adicionar projeto**
3. Digite um nome (ex: `iem-organizacao`) e crie o projeto

### 2. Ativar Firestore

1. Menu lateral → **Firestore Database** → **Criar banco de dados**
2. Escolha **Modo de produção**
3. Região: **southamerica-east1 (São Paulo)**

### 3. Obter as credenciais

1. Engrenagem → **Configurações do projeto**
2. Role até **Seus aplicativos** → clique no ícone Web
3. Registre o app e copie o `firebaseConfig`

### 4. Criar o arquivo .env.local

Na pasta `f:\im organizacao\iem-organizacao\`, crie um arquivo `.env.local`:

```
NEXT_PUBLIC_FIREBASE_API_KEY=sua_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=seu_projeto.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=seu_projeto
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=seu_projeto.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=123456789
NEXT_PUBLIC_FIREBASE_APP_ID=1:123456789:web:abc123
```

---

## Executar localmente

```bash
cd "f:\im organizacao\iem-organizacao"
npm run dev
```

Acesse: http://localhost:3000

---

## Regras do Firestore

Acesse **Firebase Console → Firestore → Regras** e cole o conteúdo do arquivo `firestore.rules`.

---

## Publicar na Vercel

1. Acesse https://vercel.com e crie uma conta
2. Clique em **Add New → Project**
3. Faça upload da pasta ou conecte ao GitHub
4. Em **Environment Variables**, adicione as mesmas variáveis do `.env.local`
5. Clique em **Deploy**

---

## Instalar como PWA no celular

**Android / Chrome:**
1. Acesse a URL no Chrome
2. Menu (3 pontos) → **Adicionar à tela inicial**

**iPhone / Safari:**
1. Acesse a URL no Safari
2. Botão Compartilhar → **Adicionar à Tela de Início**

---

## Estrutura do Projeto

```
src/
├── app/(app)/           # Páginas da aplicação
│   ├── dashboard/
│   ├── meu-dia/
│   ├── demandas/
│   ├── clientes/
│   ├── cronogramas/
│   ├── calendario/
│   ├── eventos/
│   ├── financeiro/
│   ├── relatorios/
│   └── configuracoes/
├── components/
│   ├── ui/              # Componentes base
│   ├── layout/          # Sidebar, MobileNav, TopBar
│   └── setup/           # Telas de configuração e PIN
└── lib/
    ├── firebase/        # CRUD e listeners em tempo real
    ├── types/           # TypeScript interfaces
    ├── utils/           # Formatadores e utilitários
    └── context/         # AppContext
```

---

## Tecnologias

- Next.js 14 + TypeScript
- Tailwind CSS
- Firebase Firestore (tempo real)
- @dnd-kit (Kanban drag-and-drop)
- Recharts (gráficos)
- date-fns (datas em pt-BR)
- react-hot-toast (notificações)
- Lucide React (ícones)

---

Sistema desenvolvido para uso interno da **IEM Produções**.
