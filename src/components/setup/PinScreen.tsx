'use client';

import React, { useState } from 'react';
import { Film, Lock, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { useApp } from '@/lib/context/AppContext';
import { Button } from '@/components/ui';
import toast from 'react-hot-toast';

export default function PinScreen() {
  const { settings, setPinUnlocked } = useApp();
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    // Simulate a short delay for UX
    await new Promise((r) => setTimeout(r, 300));

    if (pin === settings.pin) {
      setPinUnlocked(true);
      toast.success('Acesso liberado!');
    } else {
      setError('PIN incorreto. Tente novamente.');
      setPin('');
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="flex flex-col items-center gap-3 mb-10">
          <div className="w-16 h-16 bg-orange-500 rounded-2xl flex items-center justify-center shadow-2xl shadow-orange-500/30">
            <Film className="w-9 h-9 text-white" />
          </div>
          <div className="text-center">
            <h1 className="text-2xl font-bold text-white">{settings.agencyName}</h1>
            <p className="text-sm text-gray-400">Sistema de Organização</p>
          </div>
        </div>

        {/* PIN form */}
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
          <div className="flex items-center gap-2 mb-4">
            <Lock className="w-4 h-4 text-orange-400" />
            <p className="text-sm font-medium text-gray-300">Digite o PIN de acesso</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="relative">
              <input
                type={showPin ? 'text' : 'password'}
                value={pin}
                onChange={(e) => {
                  setPin(e.target.value);
                  setError('');
                }}
                placeholder="••••••"
                maxLength={20}
                autoFocus
                className={`
                  w-full rounded-xl border px-4 py-3 text-center text-2xl font-bold tracking-widest
                  bg-gray-800 text-white placeholder:text-gray-600
                  focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500
                  transition-colors pr-12
                  ${error ? 'border-red-500' : 'border-gray-700'}
                `}
              />
              <button
                type="button"
                onClick={() => setShowPin(!showPin)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300"
              >
                {showPin ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>

            {error && (
              <div className="flex items-center gap-2 text-red-400 text-sm">
                <AlertCircle className="w-4 h-4" />
                {error}
              </div>
            )}

            <Button type="submit" loading={loading} className="w-full" size="lg">
              Entrar
            </Button>
          </form>
        </div>

        <p className="text-center text-xs text-gray-600 mt-6">
          Contate o administrador caso não saiba o PIN.
        </p>
      </div>
    </div>
  );
}
