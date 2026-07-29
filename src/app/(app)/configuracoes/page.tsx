'use client';

import React, { useState, useEffect } from 'react';
import {
  Settings, Save, Plus, Trash2, Eye, EyeOff, Users, Palette,
  Clock, Shield, Database, Download, Upload, RefreshCw,
} from 'lucide-react';
import { Button, Card, Input, Select, Textarea, Avatar, ConfirmDialog } from '@/components/ui';
import {
  subscribeToSettings, saveSettings, subscribeToTeamMembers,
  createTeamMember, updateTeamMember, deleteTeamMember,
} from '@/lib/firebase/settings';
import { seedDemoData, deleteDemoData } from '@/lib/firebase/seed';
import { Settings as SettingsType, TeamMember } from '@/lib/types';
import { useApp } from '@/lib/context/AppContext';
import toast from 'react-hot-toast';

const memberColors = ['#f97316', '#3b82f6', '#8b5cf6', '#10b981', '#ef4444', '#ec4899', '#f59e0b', '#14b8a6'];

const TABS = [
  { id: 'agency', label: 'Agência', icon: <Palette className="w-4 h-4" /> },
  { id: 'access', label: 'Acesso', icon: <Shield className="w-4 h-4" /> },
  { id: 'team', label: 'Equipe', icon: <Users className="w-4 h-4" /> },
  { id: 'leadtimes', label: 'Antecedências', icon: <Clock className="w-4 h-4" /> },
  { id: 'data', label: 'Dados', icon: <Database className="w-4 h-4" /> },
];

export default function ConfiguracoesPage() {
  const { settings: appSettings, isConfigured } = useApp();
  const [settings, setSettings] = useState<SettingsType>(appSettings);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [tab, setTab] = useState('agency');
  const [saving, setSaving] = useState(false);
  const [showPin, setShowPin] = useState(false);
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberRole, setNewMemberRole] = useState('');
  const [deleteMemberTarget, setDeleteMemberTarget] = useState<TeamMember | null>(null);
  const [seedLoading, setSeedLoading] = useState(false);
  const [deleteSeedLoading, setDeleteSeedLoading] = useState(false);

  useEffect(() => {
    if (!isConfigured) return;
    const unsub1 = subscribeToSettings((s) => setSettings(s));
    const unsub2 = subscribeToTeamMembers((m) => setTeamMembers(m));
    return () => { unsub1(); unsub2(); };
  }, [isConfigured]);

  const setField = (key: keyof SettingsType, value: unknown) =>
    setSettings((s) => ({ ...s, [key]: value }));

  const handleSave = async () => {
    setSaving(true);
    try {
      await saveSettings(settings);
      toast.success('Configurações salvas!');
    } catch {
      toast.error('Erro ao salvar configurações.');
    }
    setSaving(false);
  };

  const handleAddMember = async () => {
    if (!newMemberName.trim()) { toast.error('Nome obrigatório'); return; }
    try {
      await createTeamMember({
        name: newMemberName.trim(),
        role: newMemberRole.trim() || null,
        color: memberColors[teamMembers.length % memberColors.length],
        active: true,
      });
      toast.success('Membro adicionado!');
      setNewMemberName('');
      setNewMemberRole('');
    } catch {
      toast.error('Erro ao adicionar membro.');
    }
  };

  const handleDeleteMember = async () => {
    if (!deleteMemberTarget) return;
    try {
      await deleteTeamMember(deleteMemberTarget.id);
      toast.success('Membro removido.');
      setDeleteMemberTarget(null);
    } catch {
      toast.error('Erro ao remover membro.');
    }
  };

  const handleSeedData = async () => {
    setSeedLoading(true);
    try {
      await seedDemoData();
      toast.success('Dados de demonstração carregados!');
    } catch {
      toast.error('Erro ao carregar dados.');
    }
    setSeedLoading(false);
  };

  const handleDeleteSeedData = async () => {
    setDeleteSeedLoading(true);
    try {
      await deleteDemoData();
      toast.success('Dados de demonstração removidos.');
    } catch {
      toast.error('Erro ao remover dados.');
    }
    setDeleteSeedLoading(false);
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Configurações</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">Gerencie as preferências do sistema</p>
        </div>
        {tab !== 'team' && tab !== 'data' && (
          <Button onClick={handleSave} loading={saving}>
            <Save className="w-4 h-4" />
            Salvar
          </Button>
        )}
      </div>

      <div className="flex gap-6 flex-col md:flex-row">
        {/* Sidebar tabs */}
        <div className="md:w-48 flex-shrink-0">
          <nav className="space-y-1">
            {TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all text-left ${
                  tab === t.id
                    ? 'bg-orange-50 dark:bg-orange-900/20 text-orange-600 dark:text-orange-400'
                    : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'
                }`}
              >
                {t.icon}
                {t.label}
              </button>
            ))}
          </nav>
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          {/* Agency */}
          {tab === 'agency' && (
            <Card>
              <h2 className="text-base font-semibold text-gray-900 dark:text-white mb-4">Informações da Agência</h2>
              <div className="space-y-4">
                <Input
                  label="Nome da agência"
                  value={settings.agencyName}
                  onChange={(e) => setField('agencyName', e.target.value)}
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Cor principal</label>
                    <div className="flex items-center gap-3">
                      <input
                        type="color"
                        value={settings.primaryColor}
                        onChange={(e) => setField('primaryColor', e.target.value)}
                        className="w-10 h-10 rounded-lg border border-gray-300 cursor-pointer"
                      />
                      <span className="text-sm text-gray-500">{settings.primaryColor}</span>
                    </div>
                  </div>
                  <Select
                    label="Fuso horário"
                    value={settings.timezone}
                    onChange={(e) => setField('timezone', e.target.value)}
                    options={[
                      { value: 'America/Sao_Paulo', label: 'América/São Paulo (GMT-3)' },
                      { value: 'America/Manaus', label: 'América/Manaus (GMT-4)' },
                      { value: 'America/Belem', label: 'América/Belém (GMT-3)' },
                    ]}
                  />
                </div>
              </div>
            </Card>
          )}

          {/* Access */}
          {tab === 'access' && (
            <div className="space-y-4">
              <Card>
                <h2 className="text-base font-semibold text-gray-900 dark:text-white mb-4">PIN de Acesso</h2>
                <div className="space-y-4">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <div
                      className={`w-11 h-6 rounded-full transition-all relative ${settings.pinEnabled ? 'bg-orange-500' : 'bg-gray-300 dark:bg-gray-600'}`}
                      onClick={() => setField('pinEnabled', !settings.pinEnabled)}
                    >
                      <div className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-all ${settings.pinEnabled ? 'left-6' : 'left-1'}`} />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900 dark:text-white">Ativar PIN de acesso</p>
                      <p className="text-xs text-gray-500">Exigir PIN para abrir o sistema</p>
                    </div>
                  </label>
                  {settings.pinEnabled && (
                    <div className="relative max-w-xs">
                      <Input
                        label="PIN"
                        type={showPin ? 'text' : 'password'}
                        value={settings.pin || ''}
                        onChange={(e) => setField('pin', e.target.value)}
                        placeholder="Digite o PIN"
                        rightIcon={
                          <button type="button" onClick={() => setShowPin(!showPin)}>
                            {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        }
                      />
                    </div>
                  )}
                </div>
              </Card>

              <Card>
                <h2 className="text-base font-semibold text-gray-900 dark:text-white mb-4">Seletor de Membro</h2>
                <label className="flex items-center gap-3 cursor-pointer">
                  <div
                    className={`w-11 h-6 rounded-full transition-all relative ${settings.memberSelectorEnabled ? 'bg-orange-500' : 'bg-gray-300 dark:bg-gray-600'}`}
                    onClick={() => setField('memberSelectorEnabled', !settings.memberSelectorEnabled)}
                  >
                    <div className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-all ${settings.memberSelectorEnabled ? 'left-6' : 'left-1'}`} />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-900 dark:text-white">Ativar seletor de membro</p>
                    <p className="text-xs text-gray-500">Permite selecionar quem está usando o sistema</p>
                  </div>
                </label>
              </Card>
            </div>
          )}

          {/* Team */}
          {tab === 'team' && (
            <div className="space-y-4">
              <Card>
                <h2 className="text-base font-semibold text-gray-900 dark:text-white mb-4">Membros da Equipe</h2>

                {/* Add member */}
                <div className="flex gap-2 mb-4 flex-wrap">
                  <Input
                    placeholder="Nome do membro"
                    value={newMemberName}
                    onChange={(e) => setNewMemberName(e.target.value)}
                    className="flex-1 min-w-[120px]"
                  />
                  <Input
                    placeholder="Função (opcional)"
                    value={newMemberRole}
                    onChange={(e) => setNewMemberRole(e.target.value)}
                    className="flex-1 min-w-[120px]"
                  />
                  <Button onClick={handleAddMember} size="md">
                    <Plus className="w-4 h-4" />
                    Adicionar
                  </Button>
                </div>

                {/* Member list */}
                <div className="space-y-2">
                  {teamMembers.length === 0 ? (
                    <p className="text-sm text-gray-400 text-center py-4">Nenhum membro cadastrado.</p>
                  ) : (
                    teamMembers.map((member) => (
                      <div key={member.id} className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-800/50 rounded-xl">
                        <Avatar name={member.name} color={member.color || undefined} />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900 dark:text-white">{member.name}</p>
                          {member.role && <p className="text-xs text-gray-500">{member.role}</p>}
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            value={member.color || '#f97316'}
                            onChange={async (e) => {
                              await updateTeamMember(member.id, { color: e.target.value });
                            }}
                            className="w-8 h-8 rounded-lg border border-gray-300 cursor-pointer"
                          />
                          <button
                            onClick={() => setDeleteMemberTarget(member)}
                            className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 text-gray-400 hover:text-red-500 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </Card>
            </div>
          )}

          {/* Lead times */}
          {tab === 'leadtimes' && (
            <Card>
              <h2 className="text-base font-semibold text-gray-900 dark:text-white mb-2">Antecedência das Tarefas</h2>
              <p className="text-sm text-gray-500 mb-5">Quantos dias antes da publicação a tarefa de produção deve ser criada automaticamente.</p>
              <div className="space-y-4">
                {[
                  { key: 'arte_estatica', label: 'Arte estática' },
                  { key: 'carrossel', label: 'Carrossel' },
                  { key: 'reels', label: 'Reels' },
                  { key: 'captacao', label: 'Captação' },
                  { key: 'story', label: 'Story' },
                  { key: 'video', label: 'Vídeo' },
                ].map((item) => (
                  <div key={item.key} className="flex items-center gap-4">
                    <span className="text-sm text-gray-700 dark:text-gray-300 flex-1">{item.label}</span>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min="0"
                        max="30"
                        value={settings.taskLeadTimes?.[item.key as keyof typeof settings.taskLeadTimes] ?? 2}
                        onChange={(e) =>
                          setField('taskLeadTimes', {
                            ...settings.taskLeadTimes,
                            [item.key]: parseInt(e.target.value) || 0,
                          })
                        }
                        className="w-16 text-center rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/30"
                      />
                      <span className="text-sm text-gray-400">dias</span>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* Data */}
          {tab === 'data' && (
            <div className="space-y-4">
              <Card>
                <h2 className="text-base font-semibold text-gray-900 dark:text-white mb-4">Dados de Demonstração</h2>
                <div className="space-y-3">
                  <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-xl">
                    <p className="text-sm text-blue-700 dark:text-blue-300">
                      Os dados de demonstração incluem clientes fictícios (Apoio Saúde, Rural Café, etc.), tarefas, eventos e lançamentos financeiros para demonstrar o funcionamento do sistema.
                    </p>
                  </div>
                  <div className="flex gap-3 flex-wrap">
                    <Button onClick={handleSeedData} loading={seedLoading} variant="outline">
                      <Download className="w-4 h-4" />
                      Carregar dados de demo
                    </Button>
                    <Button onClick={handleDeleteSeedData} loading={deleteSeedLoading} variant="danger">
                      <Trash2 className="w-4 h-4" />
                      Remover dados de demo
                    </Button>
                  </div>
                </div>
              </Card>

              <Card>
                <h2 className="text-base font-semibold text-gray-900 dark:text-white mb-2">Firebase</h2>
                <p className="text-sm text-gray-500 mb-3">Informações sobre a conexão com o Firebase Firestore.</p>
                <div className="p-3 bg-green-50 dark:bg-green-900/20 rounded-xl">
                  <p className="text-sm text-green-700 dark:text-green-400 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-green-500 inline-block" />
                    Firebase conectado com sucesso
                  </p>
                </div>
              </Card>
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={!!deleteMemberTarget}
        onClose={() => setDeleteMemberTarget(null)}
        onConfirm={handleDeleteMember}
        title="Remover membro?"
        message={`"${deleteMemberTarget?.name}" será removido da equipe. As tarefas atribuídas a ele não serão afetadas.`}
        confirmLabel="Remover"
        variant="danger"
      />
    </div>
  );
}
