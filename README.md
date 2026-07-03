# Qadar Tech - Inventory Management & AI Chatbot System

A comprehensive, modern inventory management system integrated with an AI-powered chatbot for WhatsApp and Telegram. 

## Project Architecture

This project is a monorepo containing two main components:
1. **`inventory-management`**: A modern React web dashboard built with TypeScript, Vite, Tailwind CSS, and Firebase.
2. **`chatbot-server`**: An Express server built with Node.js and TypeScript, handling WhatsApp (via Baileys) and Telegram integrations, powered by Google's Gemini Generative AI API and Firebase Admin.

---

## 📁 Repository Structure

```
inventory-management/
├── inventory-management/    # Frontend Dashboard (React + TypeScript + Vite)
│   ├── src/                 # Application source files
│   ├── cloudflare-worker/   # Optional edge workers
│   ├── public/              # Static assets
│   ├── package.json         # Frontend dependencies and scripts
│   └── vite.config.ts       # Vite bundler configuration
│
└── chatbot-server/          # Backend Chatbot Server (Node.js + Express + TS)
    ├── src/                 # Server source files
    │   ├── services/        # Chat handlers (WhatsApp, Telegram, Gemini integration)
    │   └── firebase.ts      # Firebase Admin initialization
    └── package.json         # Backend dependencies and scripts
```

---

## ✨ Features

### 💻 Inventory Management Dashboard
- **Real-Time Data**: Seamless synchronization with Firebase Firestore.
- **Analytics & Reporting**: Interactive charts showing stock levels, sales velocity, and low-stock alerts.
- **Product Management**: Create, read, update, and delete inventory items, print barcodes/QRs, and export data to PDF/Excel.
- **Modern UI/UX**: Designed with Tailwind CSS and Radix UI components (Shadcn-like styling) featuring responsive layouts.

### 🤖 AI Chatbot Server
- **Multi-Channel**: Supported channels include WhatsApp and Telegram.
- **Generative AI**: Powered by Google Gemini model to process natural language queries regarding the inventory.
- **Interactive Queries**:
  - Ask the chatbot for real-time stock levels (e.g., *"How many items do we have of X?"*).
  - Register new sales, edit stock counts, or query purchase orders directly from chat.
- **Seamless WhatsApp Authentication**: Outputs a QR code in the server terminal for quick pairing via WhatsApp Web.

---

## 🚀 Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) (v18+)
- [PNPM](https://pnpm.io/) or NPM
- Firebase Project setup
- Google Gemini API Key

---

### 1. Setting Up the Web Dashboard (`/inventory-management`)

1. Navigate to the client directory:
   ```bash
   cd inventory-management
   ```
2. Install dependencies:
   ```bash
   pnpm install
   ```
3. Create your Firebase configuration files.
4. Run the development server:
   ```bash
   pnpm dev
   ```
5. Build for production:
   ```bash
   pnpm build
   ```

---

### 2. Setting Up the Chatbot Server (`/chatbot-server`)

1. Navigate to the server directory:
   ```bash
   cd chatbot-server
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Create a `.env` file containing:
   ```env
   GEMINI_API_KEY=your_gemini_api_key
   PORT=5000
   ```
4. Place your Firebase Admin Service Account Key (`serviceAccountKey.json`) in the root of the `chatbot-server` directory.
5. Start the development server (runs with nodemon and tsx):
   ```bash
   npm run dev
   ```
6. Link your WhatsApp account by scanning the QR code printed in the console.

---

## 🛠️ Scripts & Deployment

### Dashboard (`/inventory-management`)
- `pnpm dev`: Runs Vite in local development mode.
- `pnpm build`: Compiles TypeScript and builds the optimized production package.
- `pnpm deploy-client`: Deploys the static client build.
- `pnpm deploy-server`: Deploys rules/backend configs.

### Chatbot Server (`/chatbot-server`)
- `npm run dev`: Starts the chatbot server in hot-reloading development mode.
- `npm start`: Runs the server directly using `tsx`.
