# Chronos Organization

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
- **Android Studio** (para compilar APK Android)
- **Xcode** (para compilar app iOS — requer macOS)

---

## Configuração do Firebase

### 1. Criar projeto

1. Acesse https://console.firebase.google.com
2. Clique em **Adicionar projeto**
3. Digite um nome (ex: `chronos-organization`) e crie o projeto

### 2. Ativar Firestore

1. Menu lateral → **Firestore Database** → **Criar banco de dados**
2. Escolha **Modo de produção**
3. Região: **southamerica-east1 (São Paulo)**

### 3. Obter as credenciais

1. Engrenagem → **Configurações do projeto**
2. Role até **Seus aplicativos** → clique no ícone Web
3. Registre o app e copie o `firebaseConfig`

### 4. Criar o arquivo .env.local

Na pasta do projeto, crie um arquivo `.env.local`:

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
npm run dev
```

Acesse: http://localhost:3001

---

## Regras do Firestore

Acesse **Firebase Console → Firestore → Regras** e cole o conteúdo do arquivo `firestore.rules`.

---

## 📱 Instalar como App

### PWA — Android e iOS (sem precisar compilar)

O app já é uma **Progressive Web App** instalável diretamente pelo navegador:

**Android / Chrome:**
1. Acesse a URL no Chrome
2. Menu (3 pontos) → **Adicionar à tela inicial**

**iPhone / Safari:**
1. Acesse a URL no Safari
2. Botão Compartilhar → **Adicionar à Tela de Início**

Funciona offline (service worker com cache da interface).

---

### Android — APK nativo (via Capacitor)

1. Gere a build estática e sincronize o Capacitor:
   ```bash
   npm run build:android
   ```
2. Abra o projeto no Android Studio:
   ```bash
   npm run cap:android
   ```
3. No Android Studio, conecte um dispositivo ou use o emulador
4. Clique em ▶ **Run** (ou `Build → Build Bundle(s) / APK(s) → Build APK(s)`)
5. O APK será gerado em `android/app/build/outputs/apk/debug/`

Para gerar um APK de produção assinado, configure o signing no Android Studio.

---

### iOS — App nativo (via Capacitor, requer macOS + Xcode)

1. Gere a build estática e sincronize o Capacitor:
   ```bash
   npm run build:ios
   ```
2. Abra o projeto no Xcode:
   ```bash
   npm run cap:ios
   ```
3. No Xcode, selecione o dispositivo/simulador e clique em ▶ **Run**
4. Para distribuir, vá em `Product → Archive` e envie à App Store Connect

---

### Windows — Executável .exe (via Electron)

1. Gere a build estática e empacote com Electron:
   ```bash
   npm run build:exe
   ```
2. O instalador será gerado em `release/Chronos Organization Setup 0.1.0.exe`
3. Execute o instalador para instalar no PC com atalhos na Área de Trabalho e Menu Iniciar

---

## Publicar na Vercel

1. Acesse https://vercel.com e crie uma conta
2. Clique em **Add New → Project**
3. Faça upload da pasta ou conecte ao GitHub
4. Em **Environment Variables**, adicione as mesmas variáveis do `.env.local`
5. Clique em **Deploy**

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
public/
  ├── icons/               # Ícones PWA (192, 512, maskable, apple 180)
  ├── sw.js                # Service worker para offline/instalabilidade
  └── manifest.json        # Manifest da PWA
android/                   # Projeto nativo Android (Capacitor)
ios/                       # Projeto nativo iOS (Capacitor)
build/                     # Recursos de build (ícone .ico para Electron)
main.js                    # Entry point do Electron
capacitor.config.ts        # Configuração do Capacitor
```

---

## Tecnologias

- Next.js 16 + TypeScript
- Tailwind CSS
- Firebase Firestore (tempo real)
- @dnd-kit (Kanban drag-and-drop)
- Recharts (gráficos)
- date-fns (datas em pt-BR)
- react-hot-toast (notificações)
- Lucide React (ícones)
- Capacitor (apps Android/iOS nativos)
- Electron (executável Windows)
- Service Worker (PWA offline)

---

Sistema desenvolvido para uso interno da **IEM Produções**.