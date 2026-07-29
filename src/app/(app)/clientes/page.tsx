'use client';

import React, { useState, useEffect } from 'react';
import {
  Plus, Search, Users, MoreVertical, Archive, Trash2, Edit,
  Phone, Mail, AtSign, MapPin, DollarSign, Calendar, ExternalLink,
  X, Building2, CheckCircle2,
} from 'lucide-react';
import Link from 'next/link';
import { Client, ClientStatus, PaymentMethod } from '@/lib/types';
import { subscribeToClients, createClient, updateClient, archiveClient } from '@/lib/firebase/clients';
import {
  Button, Card, Badge, Modal, Input, Select, Textarea,
  ConfirmDialog, LoadingSpinner, EmptyState, Avatar,
} from '@/components/ui';
import { formatCurrency, formatDate } from '@/lib/utils';
import { useApp } from '@/lib/context/AppContext';
import toast from 'react-hot-toast';

export const statusOptions = [
  { value: 'ativo', label: 'Ativo' },
  { value: 'inativo', label: 'Inativo' },
  { value: 'prospecto', label: 'Prospecto' },
];

export const paymentMethodOptions = [
  { value: 'pix', label: 'PIX' },
  { value: 'boleto', label: 'Boleto' },
  { value: 'cartao_credito', label: 'Cartão de Crédito' },
  { value: 'cartao_debito', label: 'Cartão de Débito' },
  { value: 'transferencia', label: 'Transferência' },
  { value: 'dinheiro', label: 'Dinheiro' },
  { value: 'outro', label: 'Outro' },
];

const clientColors = [
  '#f97316', '#3b82f6', '#8b5cf6', '#10b981', '#ef4444',
  '#ec4899', '#14b8a6', '#f59e0b', '#6366f1', '#22c55e',
];

function getClientColor(name: string): string {
  let hash = 0;
  for (const c of name) hash = c.charCodeAt(0) + ((hash << 5) - hash);
  return clientColors[Math.abs(hash) % clientColors.length];
}

const statusColors: Record<string, string> = {
  ativo: 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300',
  inativo: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400',
  arquivado: 'bg-gray-100 text-gray-500',
  prospecto: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
};

export default function ClientesPage() {
  const { currentUser, isConfigured } = useApp();
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editClient, setEditClient] = useState<Client | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<Client | null>(null);
  const [showArchived, setShowArchived] = useState(false);

  useEffect(() => {
    if (!isConfigured) { setLoading(false); return; }
    const unsub = subscribeToClients((c) => { setClients(c); setLoading(false); }, showArchived);
    return unsub;
  }, [isConfigured, showArchived]);

  const filtered = clients.filter((c) => {
    if (search && !c.name.toLowerCase().includes(search.toLowerCase()) &&
        !c.companyName?.toLowerCase().includes(search.toLowerCase()) &&
        !c.segment?.toLowerCase().includes(search.toLowerCase())) return false;
    if (filterStatus && c.status !== filterStatus) return false;
    return true;
  });

  const handleArchive = async () => {
    if (!archiveTarget) return;
    try {
      await archiveClient(archiveTarget.id, currentUser.memberId, currentUser.memberName);
      toast.success('Cliente arquivado.');
      setArchiveTarget(null);
    } catch {
      toast.error('Erro ao arquivar cliente.');
    }
  };

  if (loading) return <LoadingSpinner className="h-96" />;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Clientes</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            {clients.filter((c) => c.status === 'ativo').length} ativos · {clients.length} total
          </p>
        </div>
        <Button onClick={() => { setEditClient(null); setModalOpen(true); }}>
          <Plus className="w-4 h-4" />
          Novo cliente
        </Button>
      </div>

      {/* Toolbar */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[180px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Buscar clientes..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 focus:outline-none focus:ring-2 focus:ring-orange-500/30"
          />
          {search && <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"><X className="w-4 h-4" /></button>}
        </div>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 focus:outline-none"
        >
          <option value="">Todos os status</option>
          {statusOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        <label className="flex items-center gap-2 text-sm text-gray-500 cursor-pointer">
          <input type="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} className="rounded" />
          Incluir arquivados
        </label>
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={<Users className="w-8 h-8" />}
          title="Nenhum cliente encontrado"
          description="Cadastre seu primeiro cliente para começar."
          action={<Button onClick={() => setModalOpen(true)} size="sm"><Plus className="w-4 h-4" />Novo cliente</Button>}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((client) => (
            <ClientCard
              key={client.id}
              client={client}
              onEdit={() => { setEditClient(client); setModalOpen(true); }}
              onArchive={() => setArchiveTarget(client)}
            />
          ))}
        </div>
      )}

      {/* Client Modal */}
      <ClientModal
        open={modalOpen}
        onClose={() => { setModalOpen(false); setEditClient(null); }}
        client={editClient}
        currentUser={currentUser}
      />

      {/* Archive Confirm */}
      <ConfirmDialog
        open={!!archiveTarget}
        onClose={() => setArchiveTarget(null)}
        onConfirm={handleArchive}
        title="Arquivar cliente?"
        message={`"${archiveTarget?.name}" será arquivado e não aparecerá nos filtros principais. Você poderá restaurá-lo depois.`}
        confirmLabel="Arquivar"
        variant="warning"
      />
    </div>
  );
}

// ============================================================
// CLIENT CARD
// ============================================================

function ClientCard({ client, onEdit, onArchive }: { client: Client; onEdit: () => void; onArchive: () => void }) {
  const color = getClientColor(client.name);
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <Card hover className="relative group">
      {/* Menu */}
      <div className="absolute top-3 right-3">
        <div className="relative">
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="p-1 rounded-lg text-gray-300 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 opacity-0 group-hover:opacity-100 transition-all"
          >
            <MoreVertical className="w-4 h-4" />
          </button>
          {menuOpen && (
            <>
              <div className="fixed inset-0 z-30" onClick={() => setMenuOpen(false)} />
              <div className="absolute right-0 top-full mt-1 z-40 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-xl min-w-[140px] py-1 overflow-hidden">
                <button onClick={() => { onEdit(); setMenuOpen(false); }} className="w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-gray-50 dark:hover:bg-gray-700 text-left">
                  <Edit className="w-4 h-4" /> Editar
                </button>
                <button onClick={() => { onArchive(); setMenuOpen(false); }} className="w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-gray-50 dark:hover:bg-gray-700 text-left text-orange-600">
                  <Archive className="w-4 h-4" /> Arquivar
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      <Link href={`/clientes/perfil?id=${client.id}`}>
        <div className="space-y-3">
          {/* Avatar + Name */}
          <div className="flex items-center gap-3">
            <Avatar name={client.name} color={color} size="lg" />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">{client.name}</p>
              {client.companyName && client.companyName !== client.name && (
                <p className="text-xs text-gray-400 truncate">{client.companyName}</p>
              )}
            </div>
          </div>

          {/* Info */}
          <div className="space-y-1">
            {client.segment && (
              <p className="text-xs text-gray-500 flex items-center gap-1.5">
                <Building2 className="w-3 h-3" />{client.segment}
              </p>
            )}
            {client.services && client.services.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-1">
                {client.services.slice(0, 2).map(s => (
                  <span key={s} className="text-[10px] px-1.5 py-0.5 rounded-full bg-orange-50 text-orange-600 dark:bg-orange-900/30 dark:text-orange-400">
                    {{ marketing: 'Mkt', filmagem: 'Film', fotografia: 'Foto', casamento: 'Casam.', aniversario: 'Aniv.', drone: 'Drone' }[s] || s}
                  </span>
                ))}
                {client.services.length > 2 && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-gray-100 text-gray-600 dark:bg-gray-800">
                    +{client.services.length - 2}
                  </span>
                )}
              </div>
            )}
            {client.whatsapp && (
              <p className="text-xs text-gray-500 flex items-center gap-1.5">
                <Phone className="w-3 h-3" />{client.whatsapp}
              </p>
            )}
            {client.instagram && (
              <p className="text-xs text-gray-500 flex items-center gap-1.5">
                <AtSign className="w-3 h-3" />{client.instagram}
              </p>
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between pt-2 border-t border-gray-100 dark:border-gray-800">
            <Badge className={statusColors[client.status] || statusColors.inativo}>
              {client.status === 'ativo' ? 'Ativo' : client.status === 'prospecto' ? 'Prospecto' : 'Inativo'}
            </Badge>
            {client.monthlyValue && (
              <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                {formatCurrency(client.monthlyValue)}/mês
              </span>
            )}
          </div>
        </div>
      </Link>
    </Card>
  );
}

// ============================================================
// CLIENT MODAL
// ============================================================

export type ClientFormState = {
  name: string;
  companyName: string;
  segment: string;
  contactPerson: string;
  whatsapp: string;
  email: string;
  instagram: string;
  city: string;
  status: string;
  contractStartDate: string;
  monthlyValue: string;
  paymentDay: string;
  paymentMethod: string;
  recurringPayment: boolean;
  postsPerMonth: string;
  reelsPerMonth: string;
  storiesPerMonth: string;
  notes: string;
  driveFolderUrl: string;
  services: string[];
};

const AVAILABLE_SERVICES = [
  { id: 'marketing', label: 'Marketing (Redes Sociais)' },
  { id: 'filmagem', label: 'Filmagem' },
  { id: 'fotografia', label: 'Fotografia' },
  { id: 'casamento', label: 'Eventos de Casamento' },
  { id: 'aniversario', label: 'Aniversários' },
  { id: 'drone', label: 'Drone' },
];

export function ClientModal({ open, onClose, client, currentUser }: {
  open: boolean;
  onClose: () => void;
  client: Client | null;
  currentUser: { memberId?: string; memberName?: string };
}) {
  const [tab, setTab] = useState<'basic' | 'service' | 'financial'>('basic');
  const [form, setForm] = useState<ClientFormState>({
    name: '', companyName: '', segment: '', contactPerson: '', whatsapp: '',
    email: '', instagram: '', city: '', status: 'ativo', contractStartDate: '',
    monthlyValue: '', paymentDay: '', paymentMethod: 'pix', recurringPayment: true,
    postsPerMonth: '', reelsPerMonth: '', storiesPerMonth: '', notes: '', driveFolderUrl: '',
    services: ['marketing'],
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (client) {
      setForm({
        name: client.name || '',
        companyName: client.companyName || '',
        segment: client.segment || '',
        contactPerson: client.contactPerson || '',
        whatsapp: client.whatsapp || '',
        email: client.email || '',
        instagram: client.instagram || '',
        city: client.city || '',
        status: client.status || 'ativo',
        contractStartDate: client.contractStartDate || '',
        monthlyValue: String(client.monthlyValue || ''),
        paymentDay: String(client.paymentDay || ''),
        paymentMethod: client.paymentMethod || 'pix',
        recurringPayment: client.recurringPayment !== false,
        postsPerMonth: String(client.postsPerMonth || ''),
        reelsPerMonth: String(client.reelsPerMonth || ''),
        storiesPerMonth: String(client.storiesPerMonth || ''),
        notes: client.notes || '',
        driveFolderUrl: client.driveFolderUrl || '',
        services: client.services || (client.postsPerMonth ? ['marketing'] : []),
      });
    } else {
      setForm({ name: '', companyName: '', segment: '', contactPerson: '', whatsapp: '', email: '', instagram: '', city: '', status: 'ativo', contractStartDate: '', monthlyValue: '', paymentDay: '', paymentMethod: 'pix', recurringPayment: true, postsPerMonth: '', reelsPerMonth: '', storiesPerMonth: '', notes: '', driveFolderUrl: '', services: ['marketing'] });
      setTab('basic');
    }
  }, [client, open]);

  const set = (key: keyof ClientFormState, value: string | boolean | string[]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const toggleService = (serviceId: string) => {
    setForm((f) => ({
      ...f,
      services: f.services.includes(serviceId)
        ? f.services.filter(id => id !== serviceId)
        : [...f.services, serviceId]
    }));
  };

  const handleSave = async () => {
    if (!form.name.trim()) { toast.error('Nome do cliente obrigatório'); return; }
    setSaving(true);
    try {
      const data: Partial<Client> = {
        name: form.name.trim(),
        companyName: form.companyName || null,
        segment: form.segment || null,
        contactPerson: form.contactPerson || null,
        whatsapp: form.whatsapp || null,
        email: form.email || null,
        instagram: form.instagram || null,
        city: form.city || null,
        status: form.status as ClientStatus,
        contractStartDate: form.contractStartDate || null,
        monthlyValue: form.monthlyValue ? parseFloat(form.monthlyValue) : null,
        paymentDay: form.paymentDay ? parseInt(form.paymentDay) : null,
        paymentMethod: form.paymentMethod as PaymentMethod,
        recurringPayment: form.recurringPayment,
        postsPerMonth: form.postsPerMonth ? parseInt(form.postsPerMonth) : null,
        reelsPerMonth: form.reelsPerMonth ? parseInt(form.reelsPerMonth) : null,
        storiesPerMonth: form.storiesPerMonth ? parseInt(form.storiesPerMonth) : null,
        notes: form.notes || null,
        driveFolderUrl: form.driveFolderUrl || null,
        services: form.services,
      } as any;
      if (client) {
        await updateClient(client.id, data, currentUser.memberId, currentUser.memberName);
        toast.success('Cliente atualizado!');
      } else {
        await createClient(data as any, currentUser.memberId, currentUser.memberName);
        toast.success('Cliente criado!');
      }
      onClose();
    } catch {
      toast.error('Erro ao salvar cliente.');
    }
    setSaving(false);
  };

  const tabs = [
    { id: 'basic', label: 'Informações' },
    { id: 'service', label: 'Serviços' },
    { id: 'financial', label: 'Financeiro' },
  ];

  return (
    <Modal open={open} onClose={onClose} title={client ? 'Editar cliente' : 'Novo cliente'} size="xl">
      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 dark:bg-gray-800 rounded-lg p-1 mb-5">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id as any)}
            className={`flex-1 text-xs font-medium py-1.5 rounded-md transition-all ${
              tab === t.id ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm' : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Basic Tab */}
      {tab === 'basic' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="Nome do cliente *" placeholder="Apoio Saúde" value={form.name} onChange={(e) => set('name', e.target.value)} />
            <Input label="Nome da empresa" placeholder="Apoio Saúde Ltda" value={form.companyName} onChange={(e) => set('companyName', e.target.value)} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="Segmento" placeholder="Materiais médicos" value={form.segment} onChange={(e) => set('segment', e.target.value)} />
            <Input label="Pessoa de contato" value={form.contactPerson} onChange={(e) => set('contactPerson', e.target.value)} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="WhatsApp" placeholder="(65) 99999-0000" value={form.whatsapp} onChange={(e) => set('whatsapp', e.target.value)} />
            <Input label="E-mail" type="email" value={form.email} onChange={(e) => set('email', e.target.value)} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="Instagram" placeholder="@handle" value={form.instagram} onChange={(e) => set('instagram', e.target.value)} />
            <Input label="Cidade" value={form.city} onChange={(e) => set('city', e.target.value)} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select label="Status" options={statusOptions} value={form.status} onChange={(e) => set('status', e.target.value)} />
            <Input label="Início do contrato" type="date" value={form.contractStartDate} onChange={(e) => set('contractStartDate', e.target.value)} />
          </div>
          <Input label="Pasta Google Drive" placeholder="https://drive.google.com/..." value={form.driveFolderUrl} onChange={(e) => set('driveFolderUrl', e.target.value)} />
          <Textarea label="Observações" value={form.notes} onChange={(e) => set('notes', e.target.value)} rows={3} />
        </div>
      )}

      {/* Service Tab */}
      {tab === 'service' && (
        <div className="space-y-4 pt-2">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Serviços Prestados
              </label>
              <div className="grid grid-cols-2 gap-3">
                {AVAILABLE_SERVICES.map((s) => (
                  <label key={s.id} className="flex items-center gap-2 cursor-pointer p-2 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
                    <input
                      type="checkbox"
                      checked={form.services.includes(s.id)}
                      onChange={() => toggleService(s.id)}
                      className="rounded text-orange-500 focus:ring-orange-500 bg-gray-100 dark:bg-gray-900 border-gray-300 dark:border-gray-700"
                    />
                    <span className="text-sm text-gray-700 dark:text-gray-300">{s.label}</span>
                  </label>
                ))}
              </div>
            </div>

            {form.services.includes('marketing') && (
              <div className="space-y-4 pt-4 border-t border-gray-200 dark:border-gray-800">
                <h3 className="text-sm font-medium text-gray-900 dark:text-white">Pacote de Marketing</h3>
                <div className="grid grid-cols-3 gap-4">
                  <Input label="Posts/mês" type="number" min="0" value={form.postsPerMonth} onChange={(e) => set('postsPerMonth', e.target.value)} />
                  <Input label="Reels/mês" type="number" min="0" value={form.reelsPerMonth} onChange={(e) => set('reelsPerMonth', e.target.value)} />
                  <Input label="Stories/mês" type="number" min="0" value={form.storiesPerMonth} onChange={(e) => set('storiesPerMonth', e.target.value)} />
                </div>
              </div>
            )}
            
            <Input label="URL Pasta do Drive" type="url" placeholder="https://drive.google.com/..." value={form.driveFolderUrl} onChange={(e) => set('driveFolderUrl', e.target.value)} />
          </div>
      )}

      {/* Financial Tab */}
      {tab === 'financial' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="Valor mensal (R$)" type="number" min="0" placeholder="1200" value={form.monthlyValue} onChange={(e) => set('monthlyValue', e.target.value)} />
            <Input label="Dia de vencimento" type="number" min="1" max="31" placeholder="10" value={form.paymentDay} onChange={(e) => set('paymentDay', e.target.value)} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select label="Forma de pagamento" options={paymentMethodOptions} value={form.paymentMethod} onChange={(e) => set('paymentMethod', e.target.value)} />
            <div className="flex items-center gap-2 pt-6">
              <input type="checkbox" id="recurring" checked={form.recurringPayment} onChange={(e) => set('recurringPayment', e.target.checked)} className="rounded" />
              <label htmlFor="recurring" className="text-sm text-gray-700 dark:text-gray-300">Pagamento recorrente</label>
            </div>
          </div>
        </div>
      )}

      <div className="flex gap-3 justify-end pt-4 border-t border-gray-100 dark:border-gray-800 mt-6">
        <Button variant="outline" onClick={onClose}>Cancelar</Button>
        <Button onClick={handleSave} loading={saving}>
          {client ? 'Atualizar' : 'Criar cliente'}
        </Button>
      </div>
    </Modal>
  );
}
