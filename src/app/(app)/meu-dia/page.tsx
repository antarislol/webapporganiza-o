'use client';

import React, { useState, useEffect } from 'react';
import {
  Sun, Plus, CheckCircle2, Clock, AlertTriangle, ChevronDown, ChevronRight,
  Edit, CalendarDays, RotateCcw, User, Tag, Loader2, Circle,
} from 'lucide-react';
import { format, parseISO, addDays } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import toast from 'react-hot-toast';
import { Task, TaskType } from '@/lib/types';
import { subscribeToTodayTasks, subscribeToOverdueTasks, completeTask, reopenTask, updateTask, createTask } from '@/lib/firebase/tasks';
import { subscribeToFinancialEntries } from '@/lib/firebase/financial';
import { subscribeToEvents } from '@/lib/firebase/events';
import { FinancialEntry, Event } from '@/lib/types';
import {
  ProgressBar, Button, Card, Badge, Modal, Textarea, Input, Select,
  ConfirmDialog, LoadingSpinner, EmptyState, Avatar,
} from '@/components/ui';
import {
  taskTypeLabels, priorityColors, priorityLabels, formatDate, formatCurrency,
  isOverdue, paymentStatusColors, paymentStatusLabels, taskStatusLabels, taskStatusColors,
} from '@/lib/utils';
import { useApp } from '@/lib/context/AppContext';

// Category groups for display
const categoryGroups: { label: string; types: TaskType[] }[] = [
  { label: '🎨 Artes para criar', types: ['arte_estatica', 'carrossel'] },
  { label: '🎬 Vídeos para editar', types: ['edicao_video', 'reels'] },
  { label: '📱 Stories', types: ['story'] },
  { label: '📸 Captações', types: ['captacao', 'fotografia'] },
  { label: '💬 Texto / Legenda / Roteiro', types: ['legenda', 'roteiro', 'planejamento'] },
  { label: '🤝 Reuniões', types: ['reuniao'] },
  { label: '📋 Eventos / Casamentos', types: ['evento', 'casamento'] },
  { label: '🔧 Outros', types: ['trafego_pago', 'outro'] },
];

const taskTypeOptions = Object.entries(taskTypeLabels).map(([value, label]) => ({ value, label }));
const priorityOptions = Object.entries(priorityLabels).map(([value, label]) => ({ value, label }));

export default function MeuDiaPage() {
  const { currentUser, isConfigured } = useApp();
  const [todayTasks, setTodayTasks] = useState<Task[]>([]);
  const [overdueTasks, setOverdueTasks] = useState<Task[]>([]);
  const [payments, setPayments] = useState<FinancialEntry[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [completingId, setCompletingId] = useState<string | null>(null);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [completeModalOpen, setCompleteModalOpen] = useState(false);
  const [completeNote, setCompleteNote] = useState('');
  const [quickTaskOpen, setQuickTaskOpen] = useState(false);
  const [showCompleted, setShowCompleted] = useState(false);
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(new Set());

  const today = new Date();
  const todayStr = format(today, 'yyyy-MM-dd');

  useEffect(() => {
    if (!isConfigured) { setLoading(false); return; }
    let loaded = 0;
    const check = () => { loaded++; if (loaded >= 4) setLoading(false); };

    const unsubs = [
      subscribeToTodayTasks((t) => { setTodayTasks(t); check(); }),
      subscribeToOverdueTasks((t) => { setOverdueTasks(t); check(); }),
      subscribeToFinancialEntries((f) => { setPayments(f.filter((p) => p.dueDate === todayStr)); check(); }),
      subscribeToEvents((e) => { setEvents(e.filter((ev) => ev.date === todayStr)); check(); }),
    ];

    return () => unsubs.forEach((u) => u());
  }, [isConfigured, todayStr]);

  const allTasks = [...overdueTasks, ...todayTasks.filter((t) => !overdueTasks.find((o) => o.id === t.id))];
  const pendingTasks = allTasks.filter((t) => t.status !== 'concluido');
  const completedTasks = allTasks.filter((t) => t.status === 'concluido');
  const progress = allTasks.length > 0 ? (completedTasks.length / allTasks.length) * 100 : 0;

  const toggleGroup = (label: string) => {
    setCollapsedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(label)) next.delete(label);
      else next.add(label);
      return next;
    });
  };

  const handleComplete = async () => {
    if (!selectedTask) return;
    setCompletingId(selectedTask.id);
    try {
      await completeTask(selectedTask.id, completeNote, currentUser.memberId, currentUser.memberName);
      toast.success('Tarefa concluída! ✓');
      setCompleteModalOpen(false);
      setCompleteNote('');
      setSelectedTask(null);
    } catch {
      toast.error('Erro ao concluir tarefa.');
    }
    setCompletingId(null);
  };

  const handleReopen = async (task: Task) => {
    try {
      await reopenTask(task.id, currentUser.memberId, currentUser.memberName);
      toast.success('Tarefa reaberta.');
    } catch {
      toast.error('Erro ao reabrir tarefa.');
    }
  };

  if (loading) return <LoadingSpinner className="h-96" />;

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Sun className="w-6 h-6 text-orange-500" />
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Meu Dia</h1>
          </div>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5 capitalize">
            {format(today, "EEEE, d 'de' MMMM", { locale: ptBR })}
          </p>
        </div>
        <Button onClick={() => setQuickTaskOpen(true)}>
          <Plus className="w-4 h-4" />
          Tarefa rápida
        </Button>
      </div>

      {/* Progress Bar */}
      <Card>
        <div className="flex items-center justify-between mb-3">
          <div>
            <span className="text-sm font-semibold text-gray-900 dark:text-white">
              {completedTasks.length} de {allTasks.length} tarefas concluídas
            </span>
            {progress === 100 && allTasks.length > 0 && (
              <span className="ml-2 text-green-500 text-sm">🎉 Parabéns!</span>
            )}
          </div>
          <span className="text-sm font-bold text-orange-500">{Math.round(progress)}%</span>
        </div>
        <ProgressBar value={progress} showValue={false} height="lg" />
      </Card>

      {/* Overdue alert */}
      {overdueTasks.length > 0 && (
        <Card className="border-red-200 dark:border-red-900/40 bg-red-50 dark:bg-red-900/10">
          <div className="flex items-center gap-2 mb-3">
            <AlertTriangle className="w-5 h-5 text-red-500" />
            <h3 className="text-sm font-semibold text-red-700 dark:text-red-400">
              {overdueTasks.length} tarefa{overdueTasks.length !== 1 ? 's' : ''} atrasada{overdueTasks.length !== 1 ? 's' : ''}
            </h3>
          </div>
          <div className="space-y-2">
            {overdueTasks.slice(0, 5).map((task) => (
              <TaskRow
                key={task.id}
                task={task}
                onComplete={() => { setSelectedTask(task); setCompleteModalOpen(true); }}
                onReopen={() => handleReopen(task)}
                completing={completingId === task.id}
                overdue
              />
            ))}
          </div>
        </Card>
      )}

      {/* Today's tasks by category */}
      {pendingTasks.filter((t) => !isOverdue(t.dueDate)).length === 0 && overdueTasks.length === 0 && payments.length === 0 && events.length === 0 ? (
        <EmptyState
          icon={<CheckCircle2 className="w-8 h-8" />}
          title="Dia livre!"
          description="Nenhuma tarefa pendente para hoje. Aproveite!"
          action={<Button onClick={() => setQuickTaskOpen(true)} size="sm"><Plus className="w-4 h-4" />Adicionar tarefa</Button>}
        />
      ) : (
        <div className="space-y-4">
          {/* Group by category */}
          {categoryGroups.map((group) => {
            const groupTasks = pendingTasks.filter(
              (t) => group.types.includes(t.type) && !isOverdue(t.dueDate)
            );
            if (groupTasks.length === 0) return null;
            const collapsed = collapsedGroups.has(group.label);
            return (
              <div key={group.label}>
                <button
                  onClick={() => toggleGroup(group.label)}
                  className="flex items-center gap-2 w-full text-left mb-2 group"
                >
                  <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300">{group.label}</h2>
                  <Badge className="bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400">{groupTasks.length}</Badge>
                  {collapsed ? <ChevronRight className="w-4 h-4 text-gray-400 ml-auto" /> : <ChevronDown className="w-4 h-4 text-gray-400 ml-auto" />}
                </button>
                {!collapsed && (
                  <div className="space-y-2">
                    {groupTasks.map((task) => (
                      <TaskRow
                        key={task.id}
                        task={task}
                        onComplete={() => { setSelectedTask(task); setCompleteModalOpen(true); }}
                        onReopen={() => handleReopen(task)}
                        completing={completingId === task.id}
                      />
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          {/* Payments today */}
          {payments.length > 0 && (
            <div>
              <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 flex items-center gap-2">
                💰 Pagamentos
                <Badge className="bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400">{payments.length}</Badge>
              </h2>
              <div className="space-y-2">
                {payments.map((payment) => (
                  <Card key={payment.id} className="border-l-4 border-l-yellow-400">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-medium text-gray-900 dark:text-white">{payment.description}</p>
                        <p className="text-xs text-gray-500">{payment.clientName || ''} · {paymentStatusLabels[payment.status]}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold text-gray-900 dark:text-white">{formatCurrency(payment.amount)}</p>
                        <Badge className={paymentStatusColors[payment.status]}>{paymentStatusLabels[payment.status]}</Badge>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {/* Events today */}
          {events.length > 0 && (
            <div>
              <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 flex items-center gap-2">
                🎬 Eventos Hoje
                <Badge className="bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400">{events.length}</Badge>
              </h2>
              <div className="space-y-2">
                {events.map((event) => (
                  <Card key={event.id} className="border-l-4 border-l-purple-400">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-900 dark:text-white">{event.name}</p>
                        <p className="text-xs text-gray-500">{event.startTime && `${event.startTime} · `}{event.location}</p>
                      </div>
                      <Badge className="bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300">{event.type}</Badge>
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Completed tasks toggle */}
      {completedTasks.length > 0 && (
        <div>
          <button
            onClick={() => setShowCompleted(!showCompleted)}
            className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 transition-colors mb-2"
          >
            <CheckCircle2 className="w-4 h-4 text-green-500" />
            {completedTasks.length} tarefa{completedTasks.length !== 1 ? 's' : ''} concluída{completedTasks.length !== 1 ? 's' : ''}
            {showCompleted ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
          </button>
          {showCompleted && (
            <div className="space-y-2 opacity-60">
              {completedTasks.map((task) => (
                <TaskRow
                  key={task.id}
                  task={task}
                  onComplete={() => {}}
                  onReopen={() => handleReopen(task)}
                  completing={false}
                  completed
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Complete Task Modal */}
      <Modal open={completeModalOpen} onClose={() => { setCompleteModalOpen(false); setCompleteNote(''); }} title="Concluir tarefa">
        {selectedTask && (
          <div className="space-y-4">
            <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
              <p className="text-sm font-medium text-gray-900 dark:text-white">{selectedTask.title}</p>
              <p className="text-xs text-gray-500 mt-0.5">{selectedTask.clientName} · {taskTypeLabels[selectedTask.type]}</p>
            </div>
            <Textarea
              label="Observação (opcional)"
              placeholder="Alguma nota sobre a conclusão desta tarefa..."
              value={completeNote}
              onChange={(e) => setCompleteNote(e.target.value)}
              rows={3}
            />
            <div className="flex gap-3 justify-end">
              <Button variant="outline" onClick={() => setCompleteModalOpen(false)}>Cancelar</Button>
              <Button variant="success" onClick={handleComplete} loading={!!completingId}>
                <CheckCircle2 className="w-4 h-4" />
                Marcar como concluída
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Quick Task Modal */}
      <QuickTaskModal open={quickTaskOpen} onClose={() => setQuickTaskOpen(false)} todayStr={todayStr} currentUser={currentUser} />
    </div>
  );
}

// ============================================================
// TASK ROW
// ============================================================

function TaskRow({
  task, onComplete, onReopen, completing, overdue = false, completed = false,
}: {
  task: Task;
  onComplete: () => void;
  onReopen: () => void;
  completing: boolean;
  overdue?: boolean;
  completed?: boolean;
}) {
  return (
    <Card
      className={`border-l-4 transition-all ${
        completed
          ? 'border-l-green-400 opacity-70'
          : overdue
          ? 'border-l-red-400'
          : task.priority === 'urgente'
          ? 'border-l-red-400'
          : task.priority === 'alta'
          ? 'border-l-orange-400'
          : task.priority === 'normal'
          ? 'border-l-blue-400'
          : 'border-l-gray-200'
      }`}
      padding="sm"
    >
      <div className="flex items-start gap-3">
        {/* Complete button */}
        <button
          onClick={completed ? onReopen : onComplete}
          disabled={completing}
          className={`mt-0.5 flex-shrink-0 w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${
            completed
              ? 'border-green-500 bg-green-500 text-white'
              : 'border-gray-300 dark:border-gray-600 hover:border-orange-500'
          }`}
        >
          {completing ? (
            <Loader2 className="w-3 h-3 animate-spin" />
          ) : completed ? (
            <CheckCircle2 className="w-3 h-3" />
          ) : null}
        </button>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2 flex-wrap">
            <p className={`text-sm font-medium ${completed ? 'line-through text-gray-400' : 'text-gray-900 dark:text-white'}`}>
              {task.title}
            </p>
            <div className="flex items-center gap-1.5 flex-wrap">
              {overdue && <Badge className="bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300">Atrasada</Badge>}
              <Badge className={priorityColors[task.priority]}>{priorityLabels[task.priority]}</Badge>
              <Badge className={taskStatusColors[task.status]}>{taskStatusLabels[task.status]}</Badge>
            </div>
          </div>
          <div className="flex items-center gap-3 mt-1 text-xs text-gray-500 dark:text-gray-400 flex-wrap">
            {task.clientName && <span className="flex items-center gap-1"><User className="w-3 h-3" />{task.clientName}</span>}
            <span className="flex items-center gap-1"><Tag className="w-3 h-3" />{taskTypeLabels[task.type]}</span>
            {task.dueDate && <span className="flex items-center gap-1"><CalendarDays className="w-3 h-3" />{formatDate(task.dueDate)}</span>}
            {task.responsibleName && <span className="flex items-center gap-1"><User className="w-3 h-3" />{task.responsibleName}</span>}
            {completed && task.completedAt && (
              <span className="text-green-600">✓ {format(new Date(task.completedAt), "HH:mm")}</span>
            )}
          </div>
          {task.observations && (
            <p className="text-xs text-gray-400 mt-1 truncate">{task.observations}</p>
          )}
        </div>
      </div>
    </Card>
  );
}

// ============================================================
// QUICK TASK MODAL
// ============================================================

function QuickTaskModal({
  open, onClose, todayStr, currentUser,
}: {
  open: boolean;
  onClose: () => void;
  todayStr: string;
  currentUser: { memberId?: string; memberName?: string };
}) {
  const [title, setTitle] = useState('');
  const [type, setType] = useState<TaskType>('arte_estatica');
  const [priority, setPriority] = useState('normal');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!title.trim()) { toast.error('Título obrigatório'); return; }
    setSaving(true);
    try {
      await createTask({
        title: title.trim(),
        type: type as TaskType,
        priority: priority as any,
        status: 'a_fazer',
        dueDate: todayStr,
        isQuickTask: true,
        responsibleId: currentUser.memberId,
        responsibleName: currentUser.memberName,
      }, currentUser.memberId, currentUser.memberName);
      toast.success('Tarefa criada!');
      setTitle('');
      setType('arte_estatica');
      setPriority('normal');
      onClose();
    } catch {
      toast.error('Erro ao criar tarefa.');
    }
    setSaving(false);
  };

  return (
    <Modal open={open} onClose={onClose} title="Adicionar tarefa rápida" size="sm">
      <div className="space-y-4">
        <Input
          label="Título *"
          placeholder="Ex: Criar arte produto Apoio Saúde"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          autoFocus
        />
        <Select
          label="Tipo"
          options={taskTypeOptions}
          value={type}
          onChange={(e) => setType(e.target.value as TaskType)}
        />
        <Select
          label="Prioridade"
          options={priorityOptions}
          value={priority}
          onChange={(e) => setPriority(e.target.value)}
        />
        <div className="flex gap-3 justify-end pt-2">
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button onClick={handleSave} loading={saving}>
            <Plus className="w-4 h-4" />
            Criar tarefa
          </Button>
        </div>
      </div>
    </Modal>
  );
}
