'use client';

import React, { useState } from 'react';
import { Film, Copy, CheckCircle, ExternalLink, AlertCircle } from 'lucide-react';

const envVars = [
  { key: 'NEXT_PUBLIC_FIREBASE_API_KEY', label: 'API Key' },
  { key: 'NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN', label: 'Auth Domain' },
  { key: 'NEXT_PUBLIC_FIREBASE_PROJECT_ID', label: 'Project ID' },
  { key: 'NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET', label: 'Storage Bucket' },
  { key: 'NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID', label: 'Messaging Sender ID' },
  { key: 'NEXT_PUBLIC_FIREBASE_APP_ID', label: 'App ID' },
];

export default function SetupScreen() {
  const [copied, setCopied] = useState(false);

  const envContent = envVars.map((v) => `${v.key}=`).join('\n');

  const copyToClipboard = () => {
    navigator.clipboard.writeText(envContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl">
        {/* Logo */}
        <div className="flex flex-col items-center gap-3 mb-8 justify-center">
          <img src="/logo.png" alt="IM Produções Logo" className="w-32 h-auto mx-auto mb-2" />
          <div className="text-center">
            <h1 className="text-2xl font-bold text-white">IM Produções</h1>
            <p className="text-sm text-gray-400">Organização Interna</p>
          </div>
        </div>

        {/* Alert */}
        <div className="bg-orange-500/10 border border-orange-500/30 rounded-xl p-4 mb-6 flex gap-3">
          <AlertCircle className="w-5 h-5 text-orange-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-orange-300">Configuração necessária</p>
            <p className="text-sm text-orange-200/80 mt-1">
              Para usar o sistema, você precisa configurar o Firebase. Siga os passos abaixo.
            </p>
          </div>
        </div>

        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-6">
          <div>
            <h2 className="text-lg font-semibold text-white mb-1">Como configurar</h2>
            <p className="text-sm text-gray-400">Configure em 3 passos simples</p>
          </div>

          {/* Steps */}
          <div className="space-y-4">
            <Step number={1} title="Crie um projeto no Firebase">
              <p>Acesse <a href="https://console.firebase.google.com" target="_blank" rel="noopener" className="text-orange-400 hover:underline inline-flex items-center gap-1">console.firebase.google.com <ExternalLink className="w-3 h-3" /></a> e crie um novo projeto.</p>
              <p className="mt-1">Ative o <strong>Firestore Database</strong> e o <strong>Storage</strong> no menu lateral.</p>
            </Step>

            <Step number={2} title="Copie suas credenciais">
              <p>Vá em <strong>Configurações do Projeto</strong> → <strong>Seus aplicativos</strong> → clique no ícone Web → copie o objeto <code className="bg-gray-800 px-1 rounded text-orange-300">firebaseConfig</code>.</p>
            </Step>

            <Step number={3} title="Crie o arquivo .env.local">
              <p className="mb-3">Crie um arquivo chamado <code className="bg-gray-800 px-1 rounded text-orange-300">.env.local</code> na raiz do projeto com o conteúdo abaixo e preencha com seus valores:</p>
              <div className="relative bg-gray-800 rounded-lg p-4 font-mono text-xs text-green-400 leading-relaxed">
                <pre>{envContent}</pre>
                <button
                  onClick={copyToClipboard}
                  className="absolute top-2 right-2 p-1.5 bg-gray-700 hover:bg-gray-600 rounded-lg transition-colors text-gray-300"
                >
                  {copied ? <CheckCircle className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
            </Step>
          </div>

          <div className="border-t border-gray-800 pt-4">
            <p className="text-sm text-gray-500">
              Após criar o arquivo <code className="text-orange-300">.env.local</code> e reiniciar o servidor (<code className="text-orange-300">npm run dev</code>), o sistema estará pronto para uso.
            </p>
          </div>
        </div>

        <p className="text-center text-xs text-gray-600 mt-6">
          Nunca compartilhe suas credenciais Firebase publicamente.
        </p>
      </div>
    </div>
  );
}

function Step({ number, title, children }: { number: number; title: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-4">
      <div className="w-8 h-8 rounded-full bg-orange-500 text-white text-sm font-bold flex items-center justify-center flex-shrink-0">
        {number}
      </div>
      <div className="flex-1 pt-0.5">
        <p className="text-sm font-semibold text-white mb-1">{title}</p>
        <div className="text-sm text-gray-400 space-y-1">{children}</div>
      </div>
    </div>
  );
}
