'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import {
  ArrowLeft, Phone, Mail, AtSign, MapPin, DollarSign, Calendar,
  Edit, Archive, Layers, CheckCircle2, Clock, ExternalLink, Building2,
  Tag, User,
} from 'lucide-react';
import { Client, Task, FinancialEntry } from '@/lib/types';
import { subscribeToClient, updateClient, archiveClient } from '@/lib/firebase/clients';
import { subscribeToTasks } from '@/lib/firebase/tasks';
import { subscribeToFinancialEntries } from '@/lib/firebase/financial';
import { Button, Card, Badge, LoadingSpinner, Avatar, ConfirmDialog } from '@/components/ui';
import { formatDate, formatCurrency, taskStatusColors, taskStatusLabels, paymentStatusColors, paymentStatusLabels } from '@/lib/utils';
import { useApp } from '@/lib/context/AppContext';
import toast from 'react-hot-toast';
import { ClientModal } from '../page';

function ClientProfileContent() {
  const searchParams = useSearchParams();
  const id = searchParams.get('id');
  const router = useRouter();
  const { currentUser } = useApp();
  const [client, setClient] = useState<Client | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [financials, setFinancials] = useState<FinancialEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'demandas' | 'financeiro' | 'info'>('demandas');
  const [archiveDialog, setArchiveDialog] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);

  useEffect(() => {
    if (!id) return;
    let loaded = 0;
    const check = () => { loaded++; if (loaded >= 3) setLoading(false); };

    const unsubs = [
      subscribeToClient(id, (c) => { setClient(c); check(); }),
      subscribeToTasks((t) => { setTasks(t); check(); }, { clientId: id }),
      subscribeToFinancialEntries((f) => { setFinancials(f); check(); }, { clientId: id }),
    ];
    return () => unsubs.forEach((u) => u());
  }, [id]);

  const handleArchive = async () => {
    if (!id) return;
    try {
      await archiveClient(id, currentUser.memberId, currentUser.memberName);
      toast.success('Cliente arquivado.');
      router.push('/clientes');
    } catch {
      toast.error('Erro ao arquivar.');
    }
  };

  if (loading) return <LoadingSpinner className="h-96" />;
  if (!client) return (
    <div className="text-center py-16">
      <p className="text-gray-500">Cliente não encontrado.</p>
      <Button onClick={() => router.push('/clientes')} variant="outline" className="mt-4">Voltar</Button>
    </div>
  );

  const activeTasks = tasks.filter((t) => t.status !== 'concluido' && t.status !== 'publicado');
  const completedTasks = tasks.filter((t) => t.status === 'concluido' || t.status === 'publicado');
  const totalReceived = financials.filter((f) => f.type === 'receita' && f.status === 'pago').reduce((s, f) => s + f.amount, 0);
  const totalPending = financials.filter((f) => f.type === 'receita' && f.status !== 'pago' && f.status !== 'cancelado').reduce((s, f) => s + f.amount, 0);

  const clientColor = ['#f97316', '#3b82f6', '#8b5cf6', '#10b981', '#ef4444'][client.name.charCodeAt(0) % 5];

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Back */}
      <button onClick={() => router.push('/clientes')} className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 transition-colors">
        <ArrowLeft className="w-4 h-4" /> Voltar a Clientes
      </button>

      {/* Profile header */}
      <Card>
        <div className="flex items-start gap-4 flex-wrap">
          <Avatar name={client.name} color={clientColor} size="lg" />
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div>
                <h1 className="text-xl font-bold text-gray-900 dark:text-white">{client.name}</h1>
                {client.companyName && <p className="text-sm text-gray-500">{client.companyName}</p>}
                
                <div className="flex flex-wrap gap-2 mt-2">
                  {client.segment && (
                    <Badge className="bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400">
                      <Building2 className="w-3 h-3 mr-1" /> {client.segment}
                    </Badge>
                  )}
                  {client.services?.map(service => (
                    <Badge key={service} className="bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300">
                      <Tag className="w-3 h-3 mr-1" />
                      {{
                        marketing: 'Marketing',
                        filmagem: 'Filmagem',
                        fotografia: 'Fotografia',
                        casamento: 'Casamento',
                        aniversario: 'Aniversário',
                        drone: 'Drone'
                      }[service] || service}
                    </Badge>
                  ))}
                </div>
              </div>
              <div className="flex gap-2">
                <Badge className={
                  client.status === 'ativo' ? 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300' :
                  'bg-gray-100 text-gray-600'
                }>
                  {client.status}
                </Badge>
                <Button variant="outline" size="sm" onClick={() => setEditModalOpen(true)}>
                  <Edit className="w-4 h-4" /> Editar
                </Button>
                <Button variant="ghost" size="icon" onClick={() => setArchiveDialog(true)}>
                  <Archive className="w-4 h-4 text-gray-400" />
                </Button>
              </div>
            </div>

            {/* Contact info */}
            <div className="flex items-center gap-4 mt-3 flex-wrap">
              {client.whatsapp && (
                <a href={`https://wa.me/55${client.whatsapp.replace(/\D/g, '')}`} target="_blank" rel="noopener" className="flex items-center gap-1.5 text-sm text-green-600 hover:underline">
                  <Phone className="w-4 h-4" />{client.whatsapp}
                </a>
              )}
              {client.email && (
                <a href={`mailto:${client.email}`} className="flex items-center gap-1.5 text-sm text-blue-600 hover:underline">
                  <Mail className="w-4 h-4" />{client.email}
                </a>
              )}
              {client.instagram && (
                <a href={`https://instagram.com/${client.instagram.replace('@', '')}`} target="_blank" rel="noopener" className="flex items-center gap-1.5 text-sm text-pink-600 hover:underline">
                  <AtSign className="w-4 h-4" />{client.instagram}
                </a>
              )}
              {client.city && (
                <span className="flex items-center gap-1.5 text-sm text-gray-500">
                  <MapPin className="w-4 h-4" />{client.city}
                </span>
              )}
              {client.driveFolderUrl && (
                <a href={client.driveFolderUrl} target="_blank" rel="noopener" className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700">
                  <ExternalLink className="w-4 h-4" />Google Drive
                </a>
              )}
            </div>
          </div>
        </div>

        {/* KPI row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5 pt-5 border-t border-gray-100 dark:border-gray-800">
          <div className="text-center">
            <p className="text-lg font-bold text-orange-500">{activeTasks.length}</p>
            <p className="text-xs text-gray-500">Demandas ativas</p>
          </div>
          <div className="text-center">
            <p className="text-lg font-bold text-green-500">{completedTasks.length}</p>
            <p className="text-xs text-gray-500">Concluídas</p>
          </div>
          <div className="text-center">
            <p className="text-lg font-bold text-blue-500">{formatCurrency(totalReceived)}</p>
            <p className="text-xs text-gray-500">Total recebido</p>
          </div>
          <div className="text-center">
            <p className="text-lg font-bold text-yellow-500">{formatCurrency(totalPending)}</p>
            <p className="text-xs text-gray-500">Pendente</p>
          </div>
        </div>
      </Card>

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 dark:bg-gray-800 rounded-xl p-1 max-w-md">
        {[
          { id: 'demandas', label: `Demandas (${tasks.length})` },
          { id: 'financeiro', label: `Financeiro (${financials.length})` },
          { id: 'info', label: 'Informações' },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id as any)}
            className={`flex-1 text-xs font-medium py-2 rounded-lg transition-all ${
              tab === t.id ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm' : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab: Demandas */}
      {tab === 'demandas' && (
        <div className="space-y-2">
          {tasks.length === 0 ? (
            <Card><p className="text-center text-sm text-gray-400 py-8">Nenhuma demanda para este cliente.</p></Card>
          ) : (
            tasks.map((task) => (
              <Card key={task.id} padding="sm" className={`border-l-4 ${task.status === 'concluido' ? 'border-l-green-400 opacity-70' : 'border-l-orange-400'}`}>
                <div className="flex items-center gap-3">
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm font-medium ${task.status === 'concluido' ? 'line-through text-gray-400' : 'text-gray-900 dark:text-white'}`}>{task.title}</p>
                    <div className="flex items-center gap-2 mt-1 text-xs text-gray-500 flex-wrap">
                      {task.dueDate && <span className="flex items-center gap-1"><Calendar className="w-3 h-3" />{formatDate(task.dueDate)}</span>}
                      {task.responsibleName && <span className="flex items-center gap-1"><User className="w-3 h-3" />{task.responsibleName}</span>}
                    </div>
                  </div>
                  <Badge className={taskStatusColors[task.status]}>{taskStatusLabels[task.status]}</Badge>
                </div>
              </Card>
            ))
          )}
        </div>
      )}

      {/* Tab: Financeiro */}
      {tab === 'financeiro' && (
        <div className="space-y-2">
          {financials.length === 0 ? (
            <Card><p className="text-center text-sm text-gray-400 py-8">Nenhum lançamento financeiro para este cliente.</p></Card>
          ) : (
            financials.map((entry) => (
              <Card key={entry.id} padding="sm" className={`border-l-4 ${entry.status === 'pago' ? 'border-l-green-400' : entry.status === 'atrasado' ? 'border-l-red-400' : 'border-l-yellow-400'}`}>
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-gray-900 dark:text-white">{entry.description}</p>
                    <p className="text-xs text-gray-500 mt-0.5">Vence: {formatDate(entry.dueDate)}</p>
                  </div>
                  <div className="text-right">
                    <p className={`text-sm font-bold ${entry.type === 'receita' ? 'text-green-600' : 'text-red-500'}`}>
                      {entry.type === 'despesa' ? '-' : '+'}{formatCurrency(entry.amount)}
                    </p>
                    <Badge className={paymentStatusColors[entry.status]}>{paymentStatusLabels[entry.status]}</Badge>
                  </div>
                </div>
              </Card>
            ))
          )}
        </div>
      )}

      {/* Tab: Info */}
      {tab === 'info' && (
        <Card>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
            {[
              { label: 'Contrato iniciado', value: formatDate(client.contractStartDate) },
              { label: 'Valor mensal', value: formatCurrency(client.monthlyValue) },
              { label: 'Dia de vencimento', value: client.paymentDay ? `Dia ${client.paymentDay}` : '—' },
              { label: 'Forma de pagamento', value: client.paymentMethod?.toUpperCase() || '—' },
              { label: 'Posts/mês', value: client.postsPerMonth ? String(client.postsPerMonth) : '—' },
              { label: 'Reels/mês', value: client.reelsPerMonth ? String(client.reelsPerMonth) : '—' },
              { label: 'Stories/mês', value: client.storiesPerMonth ? String(client.storiesPerMonth) : '—' },
            ].map((item) => (
              <div key={item.label}>
                <p className="text-xs font-medium text-gray-400 uppercase tracking-wide">{item.label}</p>
                <p className="text-sm font-medium text-gray-900 dark:text-white mt-0.5">{item.value}</p>
              </div>
            ))}
          </div>
          {client.notes && (
            <div className="mt-5 pt-5 border-t border-gray-100 dark:border-gray-800">
              <p className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-1">Observações</p>
              <p className="text-sm text-gray-700 dark:text-gray-300">{client.notes}</p>
            </div>
          )}
        </Card>
      )}

      <ConfirmDialog
        open={archiveDialog}
        onClose={() => setArchiveDialog(false)}
        onConfirm={handleArchive}
        title="Arquivar cliente?"
        message={`O cliente "${client.name}" será arquivado.`}
        confirmLabel="Arquivar"
        variant="warning"
      />

      <ClientModal
        open={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        client={client}
        currentUser={currentUser}
      />
    </div>
  );
}

export default function ClientProfilePage() {
  return (
    <Suspense fallback={<LoadingSpinner className="h-96" />}>
      <ClientProfileContent />
    </Suspense>
  );
}
