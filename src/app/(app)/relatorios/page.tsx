'use client';

import React, { useState, useEffect } from 'react';
import { BarChart3, Download, Filter } from 'lucide-react';
import { Task, FinancialEntry, Client } from '@/lib/types';
import { subscribeToAllTasks } from '@/lib/firebase/tasks';
import { subscribeToFinancialEntries } from '@/lib/firebase/financial';
import { subscribeToClients } from '@/lib/firebase/clients';
import { Card, StatCard, Button, LoadingSpinner, Badge } from '@/components/ui';
import { formatCurrency, formatDate, taskTypeLabels, paymentStatusColors, paymentStatusLabels } from '@/lib/utils';
import { useApp } from '@/lib/context/AppContext';
import { format, startOfMonth, endOfMonth, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell,
} from 'recharts';
import toast from 'react-hot-toast';

export default function RelatoriosPage() {
  const { isConfigured } = useApp();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [financials, setFinancials] = useState<FinancialEntry[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [month, setMonth] = useState(format(new Date(), 'yyyy-MM'));
  const [filterClient, setFilterClient] = useState('');

  useEffect(() => {
    if (!isConfigured) { setLoading(false); return; }
    let loaded = 0;
    const check = () => { loaded++; if (loaded >= 3) setLoading(false); };
    const unsubs = [
      subscribeToAllTasks((t) => { setTasks(t); check(); }),
      subscribeToFinancialEntries((f) => { setFinancials(f); check(); }),
      subscribeToClients((c) => { setClients(c); check(); }),
    ];
    return () => unsubs.forEach((u) => u());
  }, [isConfigured]);

  const monthTasks = tasks.filter((t) => {
    const matches = t.dueDate?.startsWith(month) || t.completedAt?.startsWith(month);
    const clientMatch = !filterClient || t.clientId === filterClient;
    return matches && clientMatch;
  });

  const completedTasks = monthTasks.filter((t) => t.status === 'concluido' || t.status === 'publicado');
  const overdueTasks = tasks.filter((t) => {
    const today = format(new Date(), 'yyyy-MM-dd');
    return t.dueDate && t.dueDate < today && t.status !== 'concluido' && t.status !== 'publicado';
  });

  const monthFinancials = financials.filter((f) => f.dueDate?.startsWith(month));
  const revenue = monthFinancials.filter((f) => f.type === 'receita').reduce((s, f) => s + f.amount, 0);
  const received = monthFinancials.filter((f) => f.type === 'receita' && f.status === 'pago').reduce((s, f) => s + f.amount, 0);
  const expenses = monthFinancials.filter((f) => f.type === 'despesa').reduce((s, f) => s + f.amount, 0);
  const profit = received - expenses;

  // Tasks by type
  const tasksByType = Object.entries(taskTypeLabels).map(([type, label]) => ({
    name: label,
    value: monthTasks.filter((t) => t.type === type).length,
  })).filter((d) => d.value > 0).sort((a, b) => b.value - a.value).slice(0, 8);

  // Tasks by client
  const tasksByClient = clients.map((c) => ({
    name: c.name,
    value: monthTasks.filter((t) => t.clientId === c.id).length,
  })).filter((d) => d.value > 0).sort((a, b) => b.value - a.value).slice(0, 6);

  // Revenue by client
  const revenueByClient = clients.map((c) => ({
    name: c.name,
    value: monthFinancials.filter((f) => f.clientId === c.id && f.type === 'receita').reduce((s, f) => s + f.amount, 0),
  })).filter((d) => d.value > 0).sort((a, b) => b.value - a.value);

  const exportCSV = (data: object[], filename: string) => {
    if (data.length === 0) { toast.error('Nenhum dado para exportar'); return; }
    const keys = Object.keys(data[0]);
    const csv = [keys.join(','), ...data.map((row) => keys.map((k) => `"${(row as any)[k] ?? ''}"`).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${filename}_${month}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Exportado com sucesso!');
  };

  const colors = ['#f97316', '#3b82f6', '#8b5cf6', '#10b981', '#ef4444', '#eab308', '#ec4899'];

  if (loading) return <LoadingSpinner className="h-96" />;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Relatórios</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 capitalize">
            {format(parseISO(month + '-01'), "MMMM 'de' yyyy", { locale: ptBR })}
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button variant="outline" size="sm" onClick={() => exportCSV(monthTasks.map((t) => ({ titulo: t.title, cliente: t.clientName, tipo: t.type, status: t.status, prazo: t.dueDate || '' })), 'tarefas')}>
            <Download className="w-4 h-4" /> Exportar Tarefas CSV
          </Button>
          <Button variant="outline" size="sm" onClick={() => exportCSV(monthFinancials.map((f) => ({ descricao: f.description, cliente: f.clientName || '', tipo: f.type, valor: f.amount, vencimento: f.dueDate, status: f.status })), 'financeiro')}>
            <Download className="w-4 h-4" /> Exportar Financeiro CSV
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <input
          type="month"
          value={month}
          onChange={(e) => setMonth(e.target.value)}
          className="text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 focus:outline-none"
        />
        <select
          value={filterClient}
          onChange={(e) => setFilterClient(e.target.value)}
          className="text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 focus:outline-none"
        >
          <option value="">Todos os clientes</option>
          {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard title="Tarefas no mês" value={monthTasks.length} color="text-blue-500" />
        <StatCard title="Concluídas" value={completedTasks.length} subtitle={`${Math.round(monthTasks.length > 0 ? (completedTasks.length / monthTasks.length) * 100 : 0)}%`} color="text-green-500" />
        <StatCard title="Atrasadas" value={overdueTasks.length} color={overdueTasks.length > 0 ? 'text-red-500' : 'text-gray-400'} />
        <StatCard title="Lucro do mês" value={formatCurrency(profit)} color={profit >= 0 ? 'text-orange-500' : 'text-red-500'} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Tasks by type */}
        {tasksByType.length > 0 && (
          <Card>
            <h2 className="text-base font-semibold text-gray-900 dark:text-white mb-4">Demandas por Tipo</h2>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={tasksByType} layout="vertical" margin={{ left: 80, right: 10 }}>
                <XAxis type="number" tick={{ fontSize: 11, fill: '#9ca3af' }} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: '#9ca3af' }} width={80} />
                <Tooltip />
                <Bar dataKey="value" fill="#f97316" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </Card>
        )}

        {/* Revenue by client */}
        {revenueByClient.length > 0 && (
          <Card>
            <h2 className="text-base font-semibold text-gray-900 dark:text-white mb-4">Receita por Cliente</h2>
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={revenueByClient} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label={({ name, value }) => `${(name || '').split(' ')[0]}: ${formatCurrency(value)}`}>
                  {revenueByClient.map((_, i) => <Cell key={i} fill={colors[i % colors.length]} />)}
                </Pie>
                <Tooltip formatter={(v) => formatCurrency(Number(v) || 0)} />
              </PieChart>
            </ResponsiveContainer>
          </Card>
        )}
      </div>

      {/* Detailed tables */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Overdue tasks */}
        {overdueTasks.length > 0 && (
          <Card>
            <h2 className="text-base font-semibold text-red-600 mb-3">⚠️ Tarefas Atrasadas ({overdueTasks.length})</h2>
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {overdueTasks.slice(0, 10).map((t) => (
                <div key={t.id} className="flex items-center justify-between gap-2 text-sm">
                  <div className="min-w-0">
                    <p className="font-medium text-gray-900 dark:text-white truncate">{t.title}</p>
                    <p className="text-xs text-gray-400">{t.clientName}</p>
                  </div>
                  <span className="text-xs text-red-500 flex-shrink-0">{formatDate(t.dueDate)}</span>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* Pending payments */}
        <Card>
          <h2 className="text-base font-semibold text-gray-900 dark:text-white mb-3">💰 Pagamentos do Mês</h2>
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {monthFinancials.filter((f) => f.type === 'receita').slice(0, 10).map((f) => (
              <div key={f.id} className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{f.clientName || f.description}</p>
                  <p className="text-xs text-gray-400">{formatDate(f.dueDate)}</p>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="text-sm font-semibold text-green-600">{formatCurrency(f.amount)}</p>
                  <Badge className={paymentStatusColors[f.status]}>{paymentStatusLabels[f.status]}</Badge>
                </div>
              </div>
            ))}
            {monthFinancials.filter((f) => f.type === 'receita').length === 0 && (
              <p className="text-sm text-gray-400 text-center py-4">Nenhum lançamento neste mês</p>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
