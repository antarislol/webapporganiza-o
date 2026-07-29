'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Plus, Search, Grid3x3, List, Filter, X, Loader2,
  ChevronDown, Tag, User, Calendar, GripVertical,
  CheckCircle2, Circle, AlertTriangle, Clock,
} from 'lucide-react';
import { Task, TaskStatus, TaskType, Priority } from '@/lib/types';
import { subscribeToAllTasks, createTask, updateTask, updateTaskStatus, archiveTask } from '@/lib/firebase/tasks';
import { subscribeToClients } from '@/lib/firebase/clients';
import { Client } from '@/lib/types';
import {
  Button, Card, Badge, Modal, Input, Select, Textarea,
  ConfirmDialog, LoadingSpinner, EmptyState,
} from '@/components/ui';
import {
  taskTypeLabels, priorityColors, priorityLabels, taskStatusLabels, taskStatusColors,
  formatDate, isOverdue, priorityBorderColors,
} from '@/lib/utils';
import { useApp } from '@/lib/context/AppContext';
import toast from 'react-hot-toast';
import {
  DndContext, DragEndEvent, DragOverlay, DragStartEvent,
  PointerSensor, useSensor, useSensors, useDroppable,
} from '@dnd-kit/core';
import { useDraggable } from '@dnd-kit/core';
import { BatchTaskGeneratorModal } from '@/components/features/tasks/BatchTaskGeneratorModal';

// Kanban columns
const COLUMNS: { id: TaskStatus; label: string; color: string }[] = [
  { id: 'ideias', label: 'Ideias', color: 'border-t-gray-400' },
  { id: 'a_fazer', label: 'A Fazer', color: 'border-t-blue-400' },
  { id: 'em_producao', label: 'Em Produção', color: 'border-t-orange-400' },
  { id: 'em_revisao', label: 'Em Revisão', color: 'border-t-yellow-400' },
  { id: 'aguardando_cliente', label: 'Aguard. Cliente', color: 'border-t-purple-400' },
  { id: 'aprovado', label: 'Aprovado', color: 'border-t-green-400' },
  { id: 'agendado', label: 'Agendado', color: 'border-t-cyan-400' },
  { id: 'publicado', label: 'Publicado', color: 'border-t-emerald-400' },
  { id: 'concluido', label: 'Concluído', color: 'border-t-gray-300' },
];

const taskTypeOptions = Object.entries(taskTypeLabels).map(([value, label]) => ({ value, label }));
const priorityOptions = Object.entries(priorityLabels).map(([value, label]) => ({ value, label }));
const statusOptions = Object.entries(taskStatusLabels).map(([value, label]) => ({ value, label }));

type ViewMode = 'kanban' | 'list' | 'by-client' | 'by-responsible' | 'by-date';

export default function DemandasPage() {
  const { currentUser, isConfigured } = useApp();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<ViewMode>('kanban');
  const [search, setSearch] = useState('');
  const [filterPriority, setFilterPriority] = useState('');
  const [filterType, setFilterType] = useState('');
  const [filterClient, setFilterClient] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editTask, setEditTask] = useState<Task | null>(null);
  const [deleteTask, setDeleteTask] = useState<Task | null>(null);
  const [activeTask, setActiveTask] = useState<Task | null>(null);
  const [batchModalOpen, setBatchModalOpen] = useState(false);

  useEffect(() => {
    if (!isConfigured) { setLoading(false); return; }
    let loaded = 0;
    const check = () => { loaded++; if (loaded >= 2) setLoading(false); };
    const unsubs = [
      subscribeToAllTasks((t) => { setTasks(t); check(); }),
      subscribeToClients((c) => { setClients(c); check(); }),
    ];
    return () => unsubs.forEach((u) => u());
  }, [isConfigured]);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }));

  const filteredTasks = tasks.filter((t) => {
    if (search && !t.title.toLowerCase().includes(search.toLowerCase()) && !t.clientName?.toLowerCase().includes(search.toLowerCase())) return false;
    if (filterPriority && t.priority !== filterPriority) return false;
    if (filterType && t.type !== filterType) return false;
    if (filterClient && t.clientId !== filterClient) return false;
    return true;
  });

  const handleDragStart = (event: DragStartEvent) => {
    setActiveTask(tasks.find((t) => t.id === event.active.id) || null);
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    setActiveTask(null);
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const newStatus = over.id as TaskStatus;
    if (!COLUMNS.find((c) => c.id === newStatus)) return;

    const task = tasks.find((t) => t.id === active.id);
    if (!task || task.status === newStatus) return;

    try {
      await updateTaskStatus(String(active.id), newStatus, currentUser.memberId, currentUser.memberName);
      toast.success(`Status atualizado: ${taskStatusLabels[newStatus]}`);
    } catch {
      toast.error('Erro ao atualizar status.');
    }
  };

  const handleDelete = async () => {
    if (!deleteTask) return;
    try {
      await archiveTask(deleteTask.id);
      toast.success('Demanda arquivada.');
      setDeleteTask(null);
    } catch {
      toast.error('Erro ao arquivar demanda.');
    }
  };

  if (loading) return <LoadingSpinner className="h-96" />;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Demandas</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">{tasks.length} demandas · {tasks.filter((t) => t.status !== 'concluido').length} ativas</p>
        </div>
        {/* Actions */}
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="outline" onClick={() => setBatchModalOpen(true)}>
            <Plus className="w-4 h-4 text-orange-500" />
            Gerador Automático
          </Button>
          <Button onClick={() => setModalOpen(true)}>
            <Plus className="w-4 h-4" />
            Nova demanda
          </Button>
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex items-center gap-3 flex-wrap">
        {/* View toggle */}
        <div className="flex items-center gap-1 bg-gray-100 dark:bg-gray-800 rounded-lg p-1">
          {[
            { id: 'kanban', icon: <Grid3x3 className="w-4 h-4" />, label: 'Kanban' },
            { id: 'list', icon: <List className="w-4 h-4" />, label: 'Lista' },
          ].map((v) => (
            <button
              key={v.id}
              onClick={() => setView(v.id as ViewMode)}
              title={v.label}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                view === v.id
                  ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm'
                  : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
              }`}
            >
              {v.icon} {v.label}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative flex-1 min-w-[180px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Buscar demandas..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 focus:outline-none focus:ring-2 focus:ring-orange-500/30"
          />
          {search && <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"><X className="w-4 h-4" /></button>}
        </div>

        {/* Filters */}
        <select
          value={filterPriority}
          onChange={(e) => setFilterPriority(e.target.value)}
          className="text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 focus:outline-none"
        >
          <option value="">Prioridade</option>
          {priorityOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
          className="text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 focus:outline-none"
        >
          <option value="">Tipo</option>
          {taskTypeOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        <select
          value={filterClient}
          onChange={(e) => setFilterClient(e.target.value)}
          className="text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 focus:outline-none"
        >
          <option value="">Cliente</option>
          {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>

        {(filterPriority || filterType || filterClient) && (
          <button
            onClick={() => { setFilterPriority(''); setFilterType(''); setFilterClient(''); }}
            className="text-xs text-red-500 hover:text-red-700 flex items-center gap-1"
          >
            <X className="w-3 h-3" />Limpar filtros
          </button>
        )}
      </div>

      {/* Kanban View */}
      {view === 'kanban' && (
        <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
          <div className="flex gap-3 overflow-x-auto pb-4" style={{ minHeight: '60vh' }}>
            {COLUMNS.map((col) => {
              const colTasks = filteredTasks.filter((t) => t.status === col.id);
              return (
                <KanbanColumn
                  key={col.id}
                  column={col}
                  tasks={colTasks}
                  onAddTask={() => { setEditTask(null); setModalOpen(true); }}
                  onEditTask={(t) => { setEditTask(t); setModalOpen(true); }}
                  onDeleteTask={setDeleteTask}
                />
              );
            })}
          </div>
          <DragOverlay>
            {activeTask && <TaskCard task={activeTask} onEdit={() => {}} onDelete={() => {}} overlay />}
          </DragOverlay>
        </DndContext>
      )}

      {/* List View */}
      {view === 'list' && (
        <div className="space-y-2">
          {filteredTasks.length === 0 ? (
            <EmptyState
              icon={<List className="w-8 h-8" />}
              title="Nenhuma demanda encontrada"
              description="Crie uma nova demanda para começar."
              action={<Button onClick={() => setModalOpen(true)} size="sm"><Plus className="w-4 h-4" />Nova demanda</Button>}
            />
          ) : (
            filteredTasks.map((task) => (
              <Card key={task.id} className={`border-l-4 ${priorityBorderColors[task.priority]} hover:shadow-md transition-shadow`} padding="sm">
                <div className="flex items-center gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className={`text-sm font-medium ${task.status === 'concluido' ? 'line-through text-gray-400' : 'text-gray-900 dark:text-white'}`}>
                        {task.title}
                      </p>
                      {isOverdue(task.dueDate) && task.status !== 'concluido' && (
                        <Badge className="bg-red-100 text-red-700 text-xs">Atrasada</Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-3 mt-1 text-xs text-gray-500 flex-wrap">
                      {task.clientName && <span>{task.clientName}</span>}
                      <span>{taskTypeLabels[task.type]}</span>
                      {task.dueDate && <span>{formatDate(task.dueDate)}</span>}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0 flex-wrap">
                    <Badge className={taskStatusColors[task.status]}>{taskStatusLabels[task.status]}</Badge>
                    <Badge className={priorityColors[task.priority]}>{priorityLabels[task.priority]}</Badge>
                    <button onClick={() => { setEditTask(task); setModalOpen(true); }} className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-400">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
                    </button>
                    <button onClick={() => setDeleteTask(task)} className="p-1 rounded hover:bg-red-50 dark:hover:bg-red-900/20 text-gray-400 hover:text-red-500">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                    </button>
                  </div>
                </div>
              </Card>
            ))
          )}
        </div>
      )}

      {/* Task Modal */}
      <TaskModal
        open={modalOpen}
        onClose={() => { setModalOpen(false); setEditTask(null); }}
        task={editTask}
        clients={clients}
        currentUser={currentUser}
      />

      {/* Delete Confirm */}
      <ConfirmDialog
        open={!!deleteTask}
        onClose={() => setDeleteTask(null)}
        onConfirm={handleDelete}
        title="Excluir demanda?"
        message={`Tem certeza que deseja excluir "${deleteTask?.title}"?`}
        confirmLabel="Excluir"
        variant="danger"
      />

      <BatchTaskGeneratorModal
        open={batchModalOpen}
        onClose={() => setBatchModalOpen(false)}
        clients={clients}
        currentUser={currentUser}
      />
    </div>
  );
}

// ============================================================
// KANBAN COLUMN
// ============================================================

function KanbanColumn({
  column, tasks, onAddTask, onEditTask, onDeleteTask,
}: {
  column: (typeof COLUMNS)[0];
  tasks: Task[];
  onAddTask: () => void;
  onEditTask: (t: Task) => void;
  onDeleteTask: (t: Task) => void;
}) {
  const { isOver, setNodeRef } = useDroppable({ id: column.id });

  return (
    <div
      ref={setNodeRef}
      className={`flex-shrink-0 w-64 bg-gray-50 dark:bg-gray-900 rounded-xl border-t-4 ${column.color} border border-gray-200 dark:border-gray-800 flex flex-col ${isOver ? 'ring-2 ring-orange-400 bg-orange-50/30 dark:bg-orange-900/10' : ''}`}
    >
      <div className="flex items-center justify-between px-3 py-2.5 border-b border-gray-200 dark:border-gray-800">
        <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">{column.label}</span>
        <span className="text-xs bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-400 rounded-full px-2 py-0.5">{tasks.length}</span>
      </div>
      <div className="flex-1 p-2 space-y-2 overflow-y-auto min-h-[100px]">
        {tasks.map((task) => (
          <TaskCard key={task.id} task={task} onEdit={onEditTask} onDelete={onDeleteTask} />
        ))}
      </div>
      <div className="p-2 border-t border-gray-200 dark:border-gray-800">
        <button
          onClick={onAddTask}
          className="w-full flex items-center gap-1.5 text-xs text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 py-1 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg px-2 transition-colors"
        >
          <Plus className="w-3 h-3" /> Adicionar
        </button>
      </div>
    </div>
  );
}

// ============================================================
// TASK CARD (Draggable)
// ============================================================

function TaskCard({ task, onEdit, onDelete, overlay = false }: {
  task: Task;
  onEdit: (t: Task) => void;
  onDelete: (t: Task) => void;
  overlay?: boolean;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: task.id });

  const style = transform
    ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` }
    : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      className={`
        bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700
        p-3 space-y-2 cursor-grab active:cursor-grabbing
        border-l-4 ${priorityBorderColors[task.priority]}
        ${isDragging ? 'opacity-40 rotate-2' : 'hover:shadow-md'}
        ${overlay ? 'shadow-2xl rotate-2 opacity-95' : ''}
        transition-shadow
      `}
    >
      <div className="flex items-start justify-between gap-2">
        <p className={`text-xs font-medium leading-snug flex-1 ${task.status === 'concluido' ? 'line-through text-gray-400' : 'text-gray-900 dark:text-white'}`}>
          {task.title}
        </p>
        {!overlay && (
          <button
            onClick={(e) => { e.stopPropagation(); onEdit(task); }}
            className="p-0.5 rounded hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-300 hover:text-gray-600 dark:hover:text-gray-200 transition-colors flex-shrink-0"
            onPointerDown={(e) => e.stopPropagation()}
          >
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
          </button>
        )}
      </div>
      {task.clientName && (
        <p className="text-xs text-gray-400 truncate">{task.clientName}</p>
      )}
      <div className="flex items-center justify-between gap-1 flex-wrap">
        <Badge className="text-[10px] bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300">{taskTypeLabels[task.type]}</Badge>
        <Badge className={`text-[10px] ${priorityColors[task.priority]}`}>{priorityLabels[task.priority]}</Badge>
      </div>
      {task.dueDate && (
        <p className={`text-[10px] flex items-center gap-1 ${isOverdue(task.dueDate) && task.status !== 'concluido' ? 'text-red-500' : 'text-gray-400'}`}>
          <Calendar className="w-3 h-3" />
          {formatDate(task.dueDate)}
          {isOverdue(task.dueDate) && task.status !== 'concluido' && ' · Atrasada'}
        </p>
      )}
    </div>
  );
}

// ============================================================
// TASK MODAL (Create/Edit)
// ============================================================

function TaskModal({ open, onClose, task, clients, currentUser }: {
  open: boolean;
  onClose: () => void;
  task: Task | null;
  clients: Client[];
  currentUser: { memberId?: string; memberName?: string };
}) {
  const { teamMembers } = useApp();
  const [form, setForm] = useState({
    title: '',
    clientId: '',
    clientName: '',
    type: 'arte_estatica',
    status: 'a_fazer',
    priority: 'normal',
    description: '',
    dueDate: '',
    publicationDate: '',
    responsibleId: '',
    responsibleName: '',
    observations: '',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (task) {
      setForm({
        title: task.title || '',
        clientId: task.clientId || '',
        clientName: task.clientName || '',
        type: task.type || 'arte_estatica',
        status: task.status || 'a_fazer',
        priority: task.priority || 'normal',
        description: task.description || '',
        dueDate: task.dueDate || '',
        publicationDate: task.publicationDate || '',
        responsibleId: task.responsibleId || '',
        responsibleName: task.responsibleName || '',
        observations: task.observations || '',
      });
    } else {
      setForm({
        title: '', clientId: '', clientName: '', type: 'arte_estatica',
        status: 'a_fazer', priority: 'normal', description: '', dueDate: '',
        publicationDate: '', responsibleId: '', responsibleName: '', observations: '',
      });
    }
  }, [task, open]);

  const set = (key: string, value: string) => setForm((f) => ({ ...f, [key]: value }));

  const handleClientChange = (id: string) => {
    const client = clients.find((c) => c.id === id);
    set('clientId', id);
    set('clientName', client?.name || '');
  };

  const handleMemberChange = (id: string) => {
    const member = teamMembers.find((m) => m.id === id);
    set('responsibleId', id);
    set('responsibleName', member?.name || '');
  };

  const handleSave = async () => {
    if (!form.title.trim()) { toast.error('Título obrigatório'); return; }
    setSaving(true);
    try {
      if (task) {
        await updateTask(task.id, {
          ...form,
          type: form.type as TaskType,
          status: form.status as TaskStatus,
          priority: form.priority as Priority,
        }, currentUser.memberId, currentUser.memberName);
        toast.success('Demanda atualizada!');
      } else {
        await createTask({
          ...form,
          type: form.type as TaskType,
          status: form.status as TaskStatus,
          priority: form.priority as Priority,
        }, currentUser.memberId, currentUser.memberName);
        toast.success('Demanda criada!');
      }
      onClose();
    } catch {
      toast.error('Erro ao salvar demanda.');
    }
    setSaving(false);
  };

  const clientOptions = clients.map((c) => ({ value: c.id, label: c.name }));
  const memberOptions = teamMembers.map((m) => ({ value: m.id, label: m.name }));

  return (
    <Modal open={open} onClose={onClose} title={task ? 'Editar demanda' : 'Nova demanda'} size="lg">
      <div className="space-y-4">
        <Input label="Título *" placeholder="Título da demanda" value={form.title} onChange={(e) => set('title', e.target.value)} />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Select label="Cliente" options={clientOptions} value={form.clientId} onChange={(e) => handleClientChange(e.target.value)} placeholder="Selecionar cliente" />
          <Select label="Tipo" options={taskTypeOptions} value={form.type} onChange={(e) => set('type', e.target.value)} />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Select label="Status" options={statusOptions} value={form.status} onChange={(e) => set('status', e.target.value)} />
          <Select label="Prioridade" options={priorityOptions} value={form.priority} onChange={(e) => set('priority', e.target.value)} />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input label="Prazo" type="date" value={form.dueDate} onChange={(e) => set('dueDate', e.target.value)} />
          <Input label="Publicação" type="date" value={form.publicationDate} onChange={(e) => set('publicationDate', e.target.value)} />
        </div>
        {memberOptions.length > 0 && (
          <Select label="Responsável" options={memberOptions} value={form.responsibleId} onChange={(e) => handleMemberChange(e.target.value)} placeholder="Selecionar responsável" />
        )}
        <Textarea label="Descrição" placeholder="Descreva a demanda..." value={form.description} onChange={(e) => set('description', e.target.value)} rows={3} />
        <Textarea label="Observações" placeholder="Observações adicionais..." value={form.observations} onChange={(e) => set('observations', e.target.value)} rows={2} />
        <div className="flex gap-3 justify-end pt-2 border-t border-gray-100 dark:border-gray-800">
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button onClick={handleSave} loading={saving}>
            {task ? 'Atualizar' : 'Criar demanda'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
