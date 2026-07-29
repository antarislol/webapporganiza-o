'use client';

import React, { useState, useEffect } from 'react';
import {
  CheckCircle2, Clock, AlertTriangle, CalendarDays, Users, DollarSign,
  TrendingUp, Star, Plus, ArrowRight, Target, Zap, Circle,
} from 'lucide-react';
import { StatCard, Card, Badge, Button, LoadingSpinner } from '@/components/ui';
import { useApp } from '@/lib/context/AppContext';
import { subscribeToAllTasks } from '@/lib/firebase/tasks';
import { subscribeToFinancialEntries } from '@/lib/firebase/financial';
import { subscribeToEvents } from '@/lib/firebase/events';
import { subscribeToClients } from '@/lib/firebase/clients';
import { seedDemoData, deleteDemoData } from '@/lib/firebase/seed';
import { Task, FinancialEntry, Event, Client } from '@/lib/types';
import {
  formatDate, formatCurrency, isOverdue, isDueToday,
  taskTypeLabels, priorityColors, priorityLabels, taskStatusLabels,
} from '@/lib/utils';
import { format, startOfMonth, endOfMonth, isWithinInterval, parseISO, addDays } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import Link from 'next/link';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend,
} from 'recharts';
import toast from 'react-hot-toast';
import { ConfirmDialog } from '@/components/ui';

export default function DashboardPage() {
  const { settings, isConfigured } = useApp();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [financials, setFinancials] = useState<FinancialEntry[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [showSeedDialog, setShowSeedDialog] = useState(false);
  const [showDeleteSeedDialog, setShowDeleteSeedDialog] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [firstTime, setFirstTime] = useState(false);

  useEffect(() => {
    if (!isConfigured) { setLoading(false); return; }
    let loaded = 0;
    const check = () => { loaded++; if (loaded >= 4) setLoading(false); };

    const unsubs = [
      subscribeToAllTasks((t) => { setTasks(t); check(); }),
      subscribeToFinancialEntries((f) => { setFinancials(f); check(); }),
      subscribeToEvents((e) => { setEvents(e); check(); }),
      subscribeToClients((c) => { setClients(c); check(); }),
    ];

    return () => unsubs.forEach((u) => u());
  }, [isConfigured]);

  // Detect first time (no data)
  useEffect(() => {
    if (!loading && tasks.length === 0 && clients.length === 0) {
      setFirstTime(true);
    }
  }, [loading, tasks.length, clients.length]);

  const today = new Date();
  const todayStr = format(today, 'yyyy-MM-dd');
  const monthStart = startOfMonth(today);
  const monthEnd = endOfMonth(today);

  // Task stats
  const todayTasks = tasks.filter((t) => t.dueDate === todayStr);
  const completedToday = todayTasks.filter((t) => t.status === 'concluido');
  const overdueTasks = tasks.filter((t) => isOverdue(t.dueDate) && t.status !== 'concluido' && t.status !== 'publicado');
  const urgentTasks = tasks.filter((t) => t.priority === 'urgente' && t.status !== 'concluido');
  const weekTasks = tasks.filter((t) => {
    if (!t.dueDate) return false;
    const due = parseISO(t.dueDate);
    return isWithinInterval(due, { start: today, end: addDays(today, 7) });
  });

  // Financial stats
  const monthRevenue = financials.filter(
    (f) => f.type === 'receita' && f.dueDate?.startsWith(format(today, 'yyyy-MM'))
  );
  const monthExpenses = financials.filter(
    (f) => f.type === 'despesa' && f.dueDate?.startsWith(format(today, 'yyyy-MM'))
  );
  const totalReceivable = monthRevenue.reduce((s, f) => s + (f.amount || 0), 0);
  const totalReceived = monthRevenue.filter((f) => f.status === 'pago').reduce((s, f) => s + (f.amount || 0), 0);
  const totalPending = monthRevenue.filter((f) => f.status !== 'pago' && f.status !== 'cancelado').reduce((s, f) => s + (f.amount || 0), 0);
  const totalExpenses = monthExpenses.reduce((s, f) => s + (f.amount || 0), 0);
  const profit = totalReceived - totalExpenses;

  // Upcoming events
  const upcomingEvents = events
    .filter((e) => e.date >= todayStr)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 3);

  // Chart data
  const statusData = [
    { name: 'A Fazer', value: tasks.filter((t) => t.status === 'a_fazer').length, color: '#3b82f6' },
    { name: 'Em Produção', value: tasks.filter((t) => t.status === 'em_producao').length, color: '#f97316' },
    { name: 'Em Revisão', value: tasks.filter((t) => t.status === 'em_revisao').length, color: '#eab308' },
    { name: 'Concluído', value: tasks.filter((t) => t.status === 'concluido').length, color: '#22c55e' },
    { name: 'Publicado', value: tasks.filter((t) => t.status === 'publicado').length, color: '#10b981' },
  ].filter((d) => d.value > 0);

  const financialChartData = [
    { name: 'Previsto', value: totalReceivable, fill: '#3b82f6' },
    { name: 'Recebido', value: totalReceived, fill: '#22c55e' },
    { name: 'Despesas', value: totalExpenses, fill: '#ef4444' },
    { name: 'Lucro', value: profit, fill: '#f97316' },
  ];

  const handleSeedData = async () => {
    setSeeding(true);
    try {
      await seedDemoData();
      toast.success('Dados de demonstração carregados com sucesso!');
      setShowSeedDialog(false);
      setFirstTime(false);
    } catch (e) {
      toast.error('Erro ao carregar dados de demonstração.');
    }
    setSeeding(false);
  };

  const handleDeleteSeedData = async () => {
    setSeeding(true);
    try {
      await deleteDemoData();
      toast.success('Dados de demonstração removidos.');
      setShowDeleteSeedDialog(false);
    } catch (e) {
      toast.error('Erro ao remover dados.');
    }
    setSeeding(false);
  };

  if (loading) return <LoadingSpinner className="h-96" />;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Visão Geral
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            {format(today, "EEEE, d 'de' MMMM 'de' yyyy", { locale: ptBR })}
          </p>
        </div>
        <div className="flex gap-2">
          {tasks.some((t) => t.id.startsWith('demo_')) && (
            <Button variant="outline" size="sm" onClick={() => setShowDeleteSeedDialog(true)}>
              Remover dados demo
            </Button>
          )}
          <Link href="/meu-dia">
            <Button size="sm">
              <Clock className="w-4 h-4" />
              Meu Dia
            </Button>
          </Link>
        </div>
      </div>

      {/* First time onboarding */}
      {firstTime && (
        <Card className="border-orange-200 dark:border-orange-800 bg-orange-50 dark:bg-orange-900/20">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 bg-orange-500 rounded-xl flex items-center justify-center flex-shrink-0">
              <Zap className="w-5 h-5 text-white" />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-gray-900 dark:text-white">Bem-vindo à IM Produções!</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                Sistema configurado com sucesso. Como deseja começar?
              </p>
              <div className="flex gap-3 mt-3 flex-wrap">
                <Button onClick={() => setShowSeedDialog(true)} size="sm">
                  <Target className="w-4 h-4" />
                  Carregar dados de demonstração
                </Button>
                <Link href="/clientes">
                  <Button variant="outline" size="sm">
                    <Plus className="w-4 h-4" />
                    Começar do zero
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* KPI Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          title="Tarefas Hoje"
          value={todayTasks.length}
          subtitle={`${completedToday.length} concluídas`}
          icon={<Clock className="w-5 h-5" />}
          color="text-blue-500"
        />
        <StatCard
          title="Atrasadas"
          value={overdueTasks.length}
          subtitle="Precisam de atenção"
          icon={<AlertTriangle className="w-5 h-5" />}
          color={overdueTasks.length > 0 ? 'text-red-500' : 'text-gray-400'}
        />
        <StatCard
          title="Esta Semana"
          value={weekTasks.length}
          subtitle="Próximos 7 dias"
          icon={<CalendarDays className="w-5 h-5" />}
          color="text-purple-500"
        />
        <StatCard
          title="Clientes Ativos"
          value={clients.filter((c) => c.status === 'ativo').length}
          subtitle={`${clients.length} total`}
          icon={<Users className="w-5 h-5" />}
          color="text-orange-500"
        />
      </div>

      {/* Financial KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          title="Previsto no Mês"
          value={formatCurrency(totalReceivable)}
          icon={<TrendingUp className="w-5 h-5" />}
          color="text-blue-500"
        />
        <StatCard
          title="Recebido"
          value={formatCurrency(totalReceived)}
          icon={<CheckCircle2 className="w-5 h-5" />}
          color="text-green-500"
        />
        <StatCard
          title="Pendente"
          value={formatCurrency(totalPending)}
          icon={<DollarSign className="w-5 h-5" />}
          color={totalPending > 0 ? 'text-yellow-500' : 'text-gray-400'}
        />
        <StatCard
          title="Lucro Estimado"
          value={formatCurrency(profit)}
          icon={<TrendingUp className="w-5 h-5" />}
          color={profit >= 0 ? 'text-orange-500' : 'text-red-500'}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Prioridades de Hoje */}
        <div className="lg:col-span-2">
          <Card>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                <Zap className="w-4 h-4 text-orange-500" />
                Prioridades de Hoje
              </h2>
              <Link href="/meu-dia" className="text-xs text-orange-500 hover:text-orange-600 flex items-center gap-1">
                Ver tudo <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

            {urgentTasks.length === 0 && overdueTasks.length === 0 && todayTasks.length === 0 ? (
              <div className="text-center py-8 text-gray-400">
                <CheckCircle2 className="w-10 h-10 mx-auto mb-2 text-green-500" />
                <p className="text-sm font-medium">Tudo em dia!</p>
                <p className="text-xs">Nenhuma tarefa urgente ou atrasada.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {[...overdueTasks.slice(0, 3), ...urgentTasks.filter((t) => !overdueTasks.find((o) => o.id === t.id)).slice(0, 3), ...todayTasks.filter((t) => t.status !== 'concluido' && !overdueTasks.find((o) => o.id === t.id)).slice(0, 4)]
                  .slice(0, 8)
                  .map((task) => (
                    <div
                      key={task.id}
                      className={`flex items-center gap-3 p-3 rounded-lg border transition-colors ${
                        isOverdue(task.dueDate)
                          ? 'border-red-200 dark:border-red-900/40 bg-red-50 dark:bg-red-900/10'
                          : task.priority === 'urgente'
                          ? 'border-orange-200 dark:border-orange-900/40 bg-orange-50 dark:bg-orange-900/10'
                          : 'border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50'
                      }`}
                    >
                      <Circle className={`w-3 h-3 flex-shrink-0 ${isOverdue(task.dueDate) ? 'text-red-500' : task.priority === 'urgente' ? 'text-orange-500' : 'text-blue-400'}`} />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{task.title}</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">{task.clientName} · {taskTypeLabels[task.type]}</p>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        {isOverdue(task.dueDate) && (
                          <Badge className="bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300">Atrasada</Badge>
                        )}
                        <Badge className={priorityColors[task.priority]}>{priorityLabels[task.priority]}</Badge>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </Card>
        </div>

        {/* Próximos Eventos */}
        <div className="space-y-4">
          <Card>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                <Star className="w-4 h-4 text-orange-500" />
                Próximos Eventos
              </h2>
              <Link href="/eventos" className="text-xs text-orange-500 hover:text-orange-600">
                Ver todos
              </Link>
            </div>
            {upcomingEvents.length === 0 ? (
              <p className="text-sm text-gray-400 text-center py-4">Nenhum evento próximo</p>
            ) : (
              <div className="space-y-3">
                {upcomingEvents.map((event) => {
                  const daysUntil = Math.ceil((parseISO(event.date).getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
                  return (
                    <div key={event.id} className="flex gap-3">
                      <div className="flex-shrink-0 text-center w-10">
                        <p className="text-lg font-bold text-orange-500 leading-none">
                          {format(parseISO(event.date), 'd')}
                        </p>
                        <p className="text-xs text-gray-400 uppercase">
                          {format(parseISO(event.date), 'MMM', { locale: ptBR })}
                        </p>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{event.name}</p>
                        <p className="text-xs text-gray-500">{event.location || event.type}</p>
                        {daysUntil <= 7 && (
                          <Badge className="mt-1 bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300">
                            {daysUntil === 0 ? 'Hoje!' : daysUntil === 1 ? 'Amanhã' : `Em ${daysUntil} dias`}
                          </Badge>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>

          {/* Pagamentos vencendo */}
          <Card>
            <h2 className="text-base font-semibold text-gray-900 dark:text-white flex items-center gap-2 mb-3">
              <DollarSign className="w-4 h-4 text-orange-500" />
              Pagamentos do Mês
            </h2>
            <div className="space-y-2">
              {financials
                .filter((f) => f.type === 'receita' && f.dueDate?.startsWith(format(today, 'yyyy-MM')))
                .slice(0, 4)
                .map((f) => (
                  <div key={f.id} className="flex items-center justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-gray-700 dark:text-gray-300 truncate">{f.clientName || f.description}</p>
                      <p className="text-xs text-gray-400">Vence {formatDate(f.dueDate)}</p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-sm font-semibold text-gray-900 dark:text-white">{formatCurrency(f.amount)}</p>
                      <Badge
                        className={
                          f.status === 'pago'
                            ? 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300'
                            : f.status === 'atrasado'
                            ? 'bg-red-100 text-red-700'
                            : 'bg-yellow-100 text-yellow-700'
                        }
                      >
                        {f.status === 'pago' ? 'Pago' : f.status === 'atrasado' ? 'Atrasado' : 'Pendente'}
                      </Badge>
                    </div>
                  </div>
                ))}
              {financials.filter((f) => f.type === 'receita' && f.dueDate?.startsWith(format(today, 'yyyy-MM'))).length === 0 && (
                <p className="text-xs text-gray-400 text-center py-2">Nenhum lançamento este mês</p>
              )}
            </div>
          </Card>
        </div>
      </div>

      {/* Charts */}
      {(statusData.length > 0 || financialChartData.some((d) => d.value !== 0)) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Task status pie chart */}
          {statusData.length > 0 && (
            <Card>
              <h2 className="text-base font-semibold text-gray-900 dark:text-white mb-4">Status das Demandas</h2>
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={statusData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label={({ name, value }) => `${name}: ${value}`}>
                    {statusData.map((entry, i) => (
                      <Cell key={i} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </Card>
          )}

          {/* Financial bar chart */}
          <Card>
            <h2 className="text-base font-semibold text-gray-900 dark:text-white mb-4">Financeiro do Mês</h2>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={financialChartData} margin={{ top: 5, right: 5, bottom: 5, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" opacity={0.3} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#9ca3af' }} />
                <YAxis tick={{ fontSize: 11, fill: '#9ca3af' }} tickFormatter={(v) => `R$${(v / 1000).toFixed(0)}k`} />
                <Tooltip formatter={(v) => formatCurrency(Number(v) || 0)} />
                <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                  {financialChartData.map((entry, i) => (
                    <Cell key={i} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </Card>
        </div>
      )}

      {/* Seed dialogs */}
      <ConfirmDialog
        open={showSeedDialog}
        onClose={() => setShowSeedDialog(false)}
        onConfirm={handleSeedData}
        title="Carregar dados de demonstração?"
        message="Isso irá criar clientes, tarefas, pagamentos e eventos fictícios para demonstrar o funcionamento do sistema. Você poderá removê-los depois."
        confirmLabel="Carregar dados"
        variant="warning"
        loading={seeding}
      />
      <ConfirmDialog
        open={showDeleteSeedDialog}
        onClose={() => setShowDeleteSeedDialog(false)}
        onConfirm={handleDeleteSeedData}
        title="Remover dados de demonstração?"
        message="Todos os registros de demonstração serão removidos. Seus dados reais não serão afetados."
        confirmLabel="Remover"
        variant="danger"
        loading={seeding}
      />
    </div>
  );
}
