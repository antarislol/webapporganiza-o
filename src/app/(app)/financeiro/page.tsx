'use client';

import React, { useState, useEffect } from 'react';
import {
  DollarSign, Plus, TrendingUp, TrendingDown, AlertTriangle, CheckCircle2,
  Search, Filter, X, Edit, Archive, Check,
} from 'lucide-react';
import { FinancialEntry, FinancialType, PaymentStatus } from '@/lib/types';
import {
  subscribeToFinancialEntries, createFinancialEntry, updateFinancialEntry,
  markAsPaid, archiveFinancialEntry, createRecurringEntries,
} from '@/lib/firebase/financial';
import { subscribeToClients } from '@/lib/firebase/clients';
import { Client } from '@/lib/types';
import {
  Button, Card, Badge, Modal, Input, Select, Textarea,
  StatCard, ConfirmDialog, LoadingSpinner, EmptyState,
} from '@/components/ui';
import { formatCurrency, formatDate, paymentStatusColors, paymentStatusLabels, isOverdue } from '@/lib/utils';
import { useApp } from '@/lib/context/AppContext';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

const revenueCategoryOptions = [
  { value: 'mensalidade', label: 'Mensalidade Social Media' },
  { value: 'captacao', label: 'Captação' },
  { value: 'edicao', label: 'Edição' },
  { value: 'fotografia', label: 'Fotografia' },
  { value: 'casamento', label: 'Casamento' },
  { value: 'evento', label: 'Evento' },
  { value: 'trafego_pago', label: 'Tráfego Pago' },
  { value: 'arte', label: 'Arte' },
  { value: 'outro', label: 'Outro' },
];

const expenseCategoryOptions = [
  { value: 'equipamentos', label: 'Equipamentos' },
  { value: 'softwares', label: 'Softwares' },
  { value: 'transporte', label: 'Transporte' },
  { value: 'alimentacao', label: 'Alimentação' },
  { value: 'freelancer', label: 'Freelancer' },
  { value: 'manutencao', label: 'Manutenção' },
  { value: 'internet', label: 'Internet' },
  { value: 'anuncios', label: 'Anúncios' },
  { value: 'impostos', label: 'Impostos' },
  { value: 'outro', label: 'Outro' },
];

const paymentMethodOptions = [
  { value: 'pix', label: 'PIX' },
  { value: 'boleto', label: 'Boleto' },
  { value: 'cartao_credito', label: 'Cartão de Crédito' },
  { value: 'cartao_debito', label: 'Cartão de Débito' },
  { value: 'transferencia', label: 'Transferência' },
  { value: 'dinheiro', label: 'Dinheiro' },
];

const statusOptions = [
  { value: 'previsto', label: 'Previsto' },
  { value: 'pendente', label: 'Pendente' },
  { value: 'pago', label: 'Pago' },
  { value: 'atrasado', label: 'Atrasado' },
  { value: 'cancelado', label: 'Cancelado' },
];

export default function FinanceiroPage() {
  const { currentUser, isConfigured } = useApp();
  const [entries, setEntries] = useState<FinancialEntry[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'receitas' | 'despesas' | 'todos'>('receitas');
  const [modalOpen, setModalOpen] = useState(false);
  const [editEntry, setEditEntry] = useState<FinancialEntry | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<FinancialEntry | null>(null);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterMonth, setFilterMonth] = useState(format(new Date(), 'yyyy-MM'));

  useEffect(() => {
    if (!isConfigured) { setLoading(false); return; }
    let loaded = 0;
    const check = () => { loaded++; if (loaded >= 2) setLoading(false); };
    const unsubs = [
      subscribeToFinancialEntries((f) => { setEntries(f); check(); }),
      subscribeToClients((c) => { setClients(c); check(); }),
    ];
    return () => unsubs.forEach((u) => u());
  }, [isConfigured]);

  const filtered = entries.filter((e) => {
    if (tab === 'receitas' && e.type !== 'receita') return false;
    if (tab === 'despesas' && e.type !== 'despesa') return false;
    if (search && !e.description.toLowerCase().includes(search.toLowerCase()) &&
        !e.clientName?.toLowerCase().includes(search.toLowerCase())) return false;
    if (filterStatus && e.status !== filterStatus) return false;
    if (filterMonth && !e.dueDate?.startsWith(filterMonth)) return false;
    return true;
  });

  const today = new Date();
  const currentMonth = format(today, 'yyyy-MM');
  const monthEntries = entries.filter((e) => e.dueDate?.startsWith(currentMonth));

  const monthRevenue = monthEntries.filter((e) => e.type === 'receita').reduce((s, e) => s + e.amount, 0);
  const monthReceived = monthEntries.filter((e) => e.type === 'receita' && e.status === 'pago').reduce((s, e) => s + e.amount, 0);
  const monthPending = monthEntries.filter((e) => e.type === 'receita' && e.status !== 'pago' && e.status !== 'cancelado').reduce((s, e) => s + e.amount, 0);
  const monthOverdue = entries.filter((e) => e.type === 'receita' && e.status !== 'pago' && isOverdue(e.dueDate)).reduce((s, e) => s + e.amount, 0);
  const monthExpenses = monthEntries.filter((e) => e.type === 'despesa').reduce((s, e) => s + e.amount, 0);
  const profit = monthReceived - monthExpenses;

  const handleMarkPaid = async (entry: FinancialEntry) => {
    try {
      await markAsPaid(entry.id, format(today, 'yyyy-MM-dd'), currentUser.memberId, currentUser.memberName);
      toast.success('Marcado como pago!');
    } catch {
      toast.error('Erro ao atualizar.');
    }
  };

  const handleArchive = async () => {
    if (!archiveTarget) return;
    try {
      await archiveFinancialEntry(archiveTarget.id);
      toast.success('Lançamento arquivado.');
      setArchiveTarget(null);
    } catch {
      toast.error('Erro ao arquivar.');
    }
  };

  if (loading) return <LoadingSpinner className="h-96" />;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Financeiro</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 capitalize">
            {format(today, "MMMM 'de' yyyy", { locale: ptBR })}
          </p>
        </div>
        <Button onClick={() => { setEditEntry(null); setModalOpen(true); }}>
          <Plus className="w-4 h-4" />
          Novo lançamento
        </Button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <StatCard title="Previsto" value={formatCurrency(monthRevenue)} icon={<TrendingUp className="w-5 h-5" />} color="text-blue-500" />
        <StatCard title="Recebido" value={formatCurrency(monthReceived)} icon={<CheckCircle2 className="w-5 h-5" />} color="text-green-500" />
        <StatCard title="Pendente" value={formatCurrency(monthPending)} icon={<DollarSign className="w-5 h-5" />} color="text-yellow-500" />
        <StatCard title="Atrasado" value={formatCurrency(monthOverdue)} icon={<AlertTriangle className="w-5 h-5" />} color={monthOverdue > 0 ? 'text-red-500' : 'text-gray-400'} />
        <StatCard title="Despesas" value={formatCurrency(monthExpenses)} icon={<TrendingDown className="w-5 h-5" />} color="text-red-500" />
        <StatCard title="Lucro" value={formatCurrency(profit)} icon={<TrendingUp className="w-5 h-5" />} color={profit >= 0 ? 'text-orange-500' : 'text-red-500'} />
      </div>

      {/* Toolbar */}
      <div className="flex items-center gap-3 flex-wrap">
        {/* Tab toggle */}
        <div className="flex items-center gap-1 bg-gray-100 dark:bg-gray-800 rounded-lg p-1">
          {[
            { id: 'receitas', label: 'Receitas' },
            { id: 'despesas', label: 'Despesas' },
            { id: 'todos', label: 'Todos' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id as any)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                tab === t.id ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm' : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Month picker */}
        <input
          type="month"
          value={filterMonth}
          onChange={(e) => setFilterMonth(e.target.value)}
          className="text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 focus:outline-none"
        />

        {/* Search */}
        <div className="relative flex-1 min-w-[150px] max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Buscar..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 focus:outline-none"
          />
        </div>

        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 focus:outline-none"
        >
          <option value="">Status</option>
          {statusOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      </div>

      {/* Entries list */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={<DollarSign className="w-8 h-8" />}
          title="Nenhum lançamento encontrado"
          description="Adicione receitas e despesas para controlar o financeiro."
          action={<Button onClick={() => setModalOpen(true)} size="sm"><Plus className="w-4 h-4" />Novo lançamento</Button>}
        />
      ) : (
        <div className="space-y-2">
          {filtered.map((entry) => (
            <Card key={entry.id} padding="sm" className={`border-l-4 ${
              entry.type === 'receita'
                ? entry.status === 'pago' ? 'border-l-green-400' : isOverdue(entry.dueDate) ? 'border-l-red-400' : 'border-l-yellow-400'
                : 'border-l-gray-300'
            }`}>
              <div className="flex items-center gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{entry.description}</p>
                    {isOverdue(entry.dueDate) && entry.status !== 'pago' && (
                      <Badge className="bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300 text-[10px]">Atrasado</Badge>
                    )}
                    {entry.recurring && (
                      <Badge className="bg-blue-100 text-blue-600 dark:bg-blue-900/40 dark:text-blue-300 text-[10px]">Recorrente</Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-3 mt-0.5 text-xs text-gray-500 flex-wrap">
                    {entry.clientName && <span>{entry.clientName}</span>}
                    <span>Vence: {formatDate(entry.dueDate)}</span>
                    {entry.paymentDate && <span>Pago: {formatDate(entry.paymentDate)}</span>}
                  </div>
                </div>
                <div className="flex items-center gap-3 flex-shrink-0">
                  <div className="text-right">
                    <p className={`text-sm font-bold ${entry.type === 'receita' ? 'text-green-600 dark:text-green-400' : 'text-red-500'}`}>
                      {entry.type === 'despesa' ? '-' : '+'}{formatCurrency(entry.amount)}
                    </p>
                    <Badge className={paymentStatusColors[entry.status]}>{paymentStatusLabels[entry.status]}</Badge>
                  </div>
                  <div className="flex items-center gap-1">
                    {entry.status !== 'pago' && entry.status !== 'cancelado' && (
                      <button
                        onClick={() => handleMarkPaid(entry)}
                        title="Marcar como pago"
                        className="p-1.5 rounded-lg bg-green-50 dark:bg-green-900/20 text-green-600 hover:bg-green-100 transition-colors"
                      >
                        <Check className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      onClick={() => { setEditEntry(entry); setModalOpen(true); }}
                      className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-400"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setArchiveTarget(entry)}
                      className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-400"
                    >
                      <Archive className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Financial Modal */}
      <FinancialModal
        open={modalOpen}
        onClose={() => { setModalOpen(false); setEditEntry(null); }}
        entry={editEntry}
        clients={clients}
        currentUser={currentUser}
      />

      <ConfirmDialog
        open={!!archiveTarget}
        onClose={() => setArchiveTarget(null)}
        onConfirm={handleArchive}
        title="Arquivar lançamento?"
        message={`"${archiveTarget?.description}" será arquivado.`}
        confirmLabel="Arquivar"
        variant="danger"
      />
    </div>
  );
}

// ============================================================
// FINANCIAL MODAL
// ============================================================

function FinancialModal({ open, onClose, entry, clients, currentUser }: {
  open: boolean;
  onClose: () => void;
  entry: FinancialEntry | null;
  clients: Client[];
  currentUser: { memberId?: string; memberName?: string };
}) {
  const [form, setForm] = useState({
    type: 'receita',
    description: '',
    clientId: '',
    clientName: '',
    category: 'mensalidade',
    amount: '',
    dueDate: format(new Date(), 'yyyy-MM-dd'),
    paymentDate: '',
    paymentMethod: 'pix',
    status: 'pendente',
    recurring: false,
    recurringMonths: '12',
    observations: '',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (entry) {
      setForm({
        type: entry.type || 'receita',
        description: entry.description || '',
        clientId: entry.clientId || '',
        clientName: entry.clientName || '',
        category: entry.category || 'mensalidade',
        amount: String(entry.amount || ''),
        dueDate: entry.dueDate || '',
        paymentDate: entry.paymentDate || '',
        paymentMethod: entry.paymentMethod || 'pix',
        status: entry.status || 'pendente',
        recurring: entry.recurring || false,
        recurringMonths: String(entry.recurringMonths || 12),
        observations: entry.observations || '',
      });
    } else {
      setForm({ type: 'receita', description: '', clientId: '', clientName: '', category: 'mensalidade', amount: '', dueDate: format(new Date(), 'yyyy-MM-dd'), paymentDate: '', paymentMethod: 'pix', status: 'pendente', recurring: false, recurringMonths: '12', observations: '' });
    }
  }, [entry, open]);

  const set = (key: string, value: string | boolean) => setForm((f) => ({ ...f, [key]: value }));

  const handleClientChange = (id: string) => {
    const client = clients.find((c) => c.id === id);
    setForm((f) => {
      const isMensalidade = f.type === 'receita' && f.category === 'mensalidade';
      return {
        ...f,
        clientId: id,
        clientName: client?.name || '',
        // Auto-fill amount and description if it's a monthly fee
        amount: isMensalidade && client?.monthlyValue ? String(client.monthlyValue) : f.amount,
        description: isMensalidade && client?.name ? `Mensalidade ${client.name}` : f.description,
        // Auto-fill payment day if available
        dueDate: isMensalidade && client?.paymentDay ? `${format(new Date(), 'yyyy-MM')}-${String(client.paymentDay).padStart(2, '0')}` : f.dueDate,
      };
    });
  };

  const handleSave = async () => {
    if (!form.description.trim()) { toast.error('Descrição obrigatória'); return; }
    if (!form.amount || isNaN(parseFloat(form.amount))) { toast.error('Valor inválido'); return; }
    setSaving(true);
    try {
      const data: any = {
        type: form.type,
        description: form.description,
        clientId: form.clientId || null,
        clientName: form.clientName || null,
        dueDate: form.dueDate,
        amount: parseFloat(form.amount.replace(',', '.')),
        status: form.status,
        paymentDate: form.paymentDate || null,
        paymentMethod: form.paymentMethod,
        category: form.category,
        recurring: form.recurring,
        observations: form.observations || null,
      };

      if (entry) {
        await updateFinancialEntry(entry.id, data, currentUser.memberId, currentUser.memberName);
        toast.success('Lançamento atualizado!');
      } else if (form.recurring && parseInt(form.recurringMonths) > 1) {
        await createRecurringEntries(data, parseInt(form.recurringMonths) - 1);
        toast.success(`Lançamento criado com ${form.recurringMonths} parcelas!`);
      } else {
        await createFinancialEntry(data, currentUser.memberId, currentUser.memberName);
        toast.success('Lançamento criado!');
      }
      onClose();
    } catch {
      toast.error('Erro ao salvar.');
    }
    setSaving(false);
  };

  const categoryOptions = form.type === 'receita' ? revenueCategoryOptions : expenseCategoryOptions;
  const clientOptions = clients.map((c) => ({ value: c.id, label: c.name }));

  return (
    <Modal open={open} onClose={onClose} title={entry ? 'Editar lançamento' : 'Novo lançamento'} size="lg">
      <div className="space-y-4">
        {/* Type toggle */}
        <div className="flex gap-1 bg-gray-100 dark:bg-gray-800 rounded-lg p-1">
          {[{ id: 'receita', label: '💚 Receita' }, { id: 'despesa', label: '🔴 Despesa' }].map((t) => (
            <button
              key={t.id}
              onClick={() => { set('type', t.id); set('category', t.id === 'receita' ? 'mensalidade' : 'softwares'); }}
              className={`flex-1 py-1.5 rounded-md text-xs font-medium transition-all ${form.type === t.id ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm' : 'text-gray-500'}`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <Input label="Descrição *" placeholder="Ex: Mensalidade Apoio Saúde" value={form.description} onChange={(e) => set('description', e.target.value)} />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Select label="Cliente" options={clientOptions} value={form.clientId} onChange={(e) => handleClientChange(e.target.value)} placeholder="Selecionar (opcional)" />
          <Select label="Categoria" options={categoryOptions} value={form.category} onChange={(e) => set('category', e.target.value)} />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input label="Valor (R$) *" type="number" min="0" step="0.01" placeholder="1200.00" value={form.amount} onChange={(e) => set('amount', e.target.value)} />
          <Input label="Vencimento" type="date" value={form.dueDate} onChange={(e) => set('dueDate', e.target.value)} />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Select label="Forma de pagamento" options={paymentMethodOptions} value={form.paymentMethod} onChange={(e) => set('paymentMethod', e.target.value)} />
          <Select label="Status" options={statusOptions} value={form.status} onChange={(e) => set('status', e.target.value)} />
        </div>
        {form.status === 'pago' && (
          <Input label="Data do pagamento" type="date" value={form.paymentDate} onChange={(e) => set('paymentDate', e.target.value)} />
        )}

        {/* Recurring */}
        {!entry && (
          <div className="p-3 bg-gray-50 dark:bg-gray-800/50 rounded-lg space-y-3">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.recurring} onChange={(e) => set('recurring', e.target.checked)} className="rounded" />
              <span className="text-sm text-gray-700 dark:text-gray-300">Pagamento recorrente</span>
            </label>
            {form.recurring && (
              <Input
                label="Quantidade de meses"
                type="number"
                min="2"
                max="60"
                value={form.recurringMonths}
                onChange={(e) => set('recurringMonths', e.target.value)}
                hint="Serão criadas parcelas para os próximos meses automaticamente"
              />
            )}
          </div>
        )}

        <Textarea label="Observações" value={form.observations} onChange={(e) => set('observations', e.target.value)} rows={2} />
        <div className="flex gap-3 justify-end pt-2 border-t border-gray-100 dark:border-gray-800">
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button onClick={handleSave} loading={saving}>
            {entry ? 'Atualizar' : 'Criar lançamento'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
