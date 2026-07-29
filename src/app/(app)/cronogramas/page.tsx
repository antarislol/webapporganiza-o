'use client';

import React, { useState, useEffect } from 'react';
import { Plus, CalendarDays, ChevronLeft, ChevronRight, Grid3x3, List } from 'lucide-react';
import { ScheduleItem, Client } from '@/lib/types';
import { subscribeToSchedules, createScheduleItem, updateScheduleItem, deleteScheduleItem } from '@/lib/firebase/schedules';
import { subscribeToClients } from '@/lib/firebase/clients';
import { Button, Card, Badge, Modal, Input, Select, Textarea, LoadingSpinner, EmptyState } from '@/components/ui';
import { formatDate } from '@/lib/utils';
import { useApp } from '@/lib/context/AppContext';
import toast from 'react-hot-toast';
import {
  format, startOfMonth, endOfMonth, eachDayOfInterval, getDay,
  addMonths, subMonths, isSameMonth, isToday, parseISO,
} from 'date-fns';
import { ptBR } from 'date-fns/locale';

const contentTypeOptions = [
  { value: 'arte_estatica', label: 'Arte Estática' },
  { value: 'carrossel', label: 'Carrossel' },
  { value: 'story', label: 'Story' },
  { value: 'reels', label: 'Reels' },
  { value: 'video', label: 'Vídeo' },
  { value: 'foto', label: 'Foto' },
  { value: 'texto', label: 'Texto' },
  { value: 'outro', label: 'Outro' },
];

const statusOptions = [
  { value: 'planejado', label: 'Planejado' },
  { value: 'em_producao', label: 'Em Produção' },
  { value: 'aprovado', label: 'Aprovado' },
  { value: 'agendado', label: 'Agendado' },
  { value: 'publicado', label: 'Publicado' },
];

const contentTypeColors: Record<string, string> = {
  arte_estatica: 'bg-blue-100 text-blue-700',
  carrossel: 'bg-purple-100 text-purple-700',
  story: 'bg-pink-100 text-pink-700',
  reels: 'bg-red-100 text-red-700',
  video: 'bg-orange-100 text-orange-700',
  foto: 'bg-yellow-100 text-yellow-700',
  texto: 'bg-gray-100 text-gray-700',
  outro: 'bg-gray-100 text-gray-600',
};

export default function CronogramasPage() {
  const { currentUser, isConfigured } = useApp();
  const [items, setItems] = useState<ScheduleItem[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedClient, setSelectedClient] = useState('');
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [view, setView] = useState<'calendar' | 'list'>('calendar');
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<ScheduleItem | null>(null);
  const [selectedDate, setSelectedDate] = useState('');

  useEffect(() => {
    if (!isConfigured) { setLoading(false); return; }
    let loaded = 0;
    const check = () => { loaded++; if (loaded >= 2) setLoading(false); };
    const unsubs = [
      subscribeToSchedules((i) => { setItems(i); check(); }, selectedClient || undefined),
      subscribeToClients((c) => { setClients(c); check(); }),
    ];
    return () => unsubs.forEach((u) => u());
  }, [isConfigured, selectedClient]);

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const monthDays = eachDayOfInterval({ start: monthStart, end: monthEnd });
  const startPad = getDay(monthStart);

  const getItemsForDate = (date: string) => items.filter((i) => i.date === date);

  if (loading) return <LoadingSpinner className="h-96" />;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Cronogramas</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">{items.length} publicações no período</p>
        </div>
        <Button onClick={() => { setEditItem(null); setModalOpen(true); }}>
          <Plus className="w-4 h-4" />
          Nova publicação
        </Button>
      </div>

      {/* Toolbar */}
      <div className="flex items-center gap-3 flex-wrap">
        <select
          value={selectedClient}
          onChange={(e) => setSelectedClient(e.target.value)}
          className="text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 focus:outline-none"
        >
          <option value="">Todos os clientes</option>
          {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>

        <div className="flex items-center gap-1 bg-gray-100 dark:bg-gray-800 rounded-lg p-1">
          <button onClick={() => setView('calendar')} className={`p-1.5 rounded-md transition-all ${view === 'calendar' ? 'bg-white dark:bg-gray-700 shadow-sm' : 'text-gray-500'}`}>
            <Grid3x3 className="w-4 h-4" />
          </button>
          <button onClick={() => setView('list')} className={`p-1.5 rounded-md transition-all ${view === 'list' ? 'bg-white dark:bg-gray-700 shadow-sm' : 'text-gray-500'}`}>
            <List className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-2 ml-auto">
          <button onClick={() => setCurrentMonth((m) => subMonths(m, 1))} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800">
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-sm font-medium text-gray-900 dark:text-white capitalize min-w-[140px] text-center">
            {format(currentMonth, "MMMM 'de' yyyy", { locale: ptBR })}
          </span>
          <button onClick={() => setCurrentMonth((m) => addMonths(m, 1))} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800">
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Calendar view */}
      {view === 'calendar' && (
        <Card padding="none">
          {/* Day headers */}
          <div className="grid grid-cols-7 border-b border-gray-200 dark:border-gray-800">
            {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map((d) => (
              <div key={d} className="py-2 text-center text-xs font-medium text-gray-500">{d}</div>
            ))}
          </div>
          {/* Calendar grid */}
          <div className="grid grid-cols-7">
            {Array.from({ length: startPad }).map((_, i) => (
              <div key={`pad-${i}`} className="min-h-[80px] border-b border-r border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/50" />
            ))}
            {monthDays.map((day) => {
              const dateStr = format(day, 'yyyy-MM-dd');
              const dayItems = getItemsForDate(dateStr);
              const today = isToday(day);
              return (
                <div
                  key={dateStr}
                  onClick={() => { setSelectedDate(dateStr); setModalOpen(true); }}
                  className={`min-h-[80px] border-b border-r border-gray-100 dark:border-gray-800 p-1.5 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors ${today ? 'bg-orange-50 dark:bg-orange-900/10' : ''}`}
                >
                  <span className={`text-xs font-medium w-6 h-6 flex items-center justify-center rounded-full ${today ? 'bg-orange-500 text-white' : 'text-gray-500'}`}>
                    {format(day, 'd')}
                  </span>
                  <div className="space-y-0.5 mt-1">
                    {dayItems.slice(0, 3).map((item) => (
                      <div
                        key={item.id}
                        onClick={(e) => { e.stopPropagation(); setEditItem(item); setModalOpen(true); }}
                        className={`text-[10px] truncate px-1 py-0.5 rounded font-medium ${contentTypeColors[item.contentType] || 'bg-gray-100 text-gray-600'}`}
                      >
                        {item.clientName && <span className="font-bold">{item.clientName.split(' ')[0]} · </span>}
                        {item.title || item.contentType}
                      </div>
                    ))}
                    {dayItems.length > 3 && (
                      <span className="text-[10px] text-gray-400">+{dayItems.length - 3} mais</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* List view */}
      {view === 'list' && (
        <div className="space-y-2">
          {items.filter((i) => i.date >= format(monthStart, 'yyyy-MM-dd') && i.date <= format(monthEnd, 'yyyy-MM-dd')).length === 0 ? (
            <EmptyState
              icon={<CalendarDays className="w-8 h-8" />}
              title="Nenhuma publicação neste mês"
              description="Adicione publicações ao cronograma."
              action={<Button onClick={() => setModalOpen(true)} size="sm"><Plus className="w-4 h-4" />Nova publicação</Button>}
            />
          ) : (
            items
              .filter((i) => i.date >= format(monthStart, 'yyyy-MM-dd') && i.date <= format(monthEnd, 'yyyy-MM-dd'))
              .sort((a, b) => a.date.localeCompare(b.date))
              .map((item) => (
                <Card key={item.id} padding="sm" className="hover:shadow-md transition-shadow">
                  <div className="flex items-center gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-medium text-gray-900 dark:text-white">{item.title || '(Sem título)'}</p>
                        <Badge className={contentTypeColors[item.contentType] || 'bg-gray-100 text-gray-600'}>
                          {contentTypeOptions.find((o) => o.value === item.contentType)?.label}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-3 mt-0.5 text-xs text-gray-500">
                        <span>{item.clientName}</span>
                        <span>{formatDate(item.date)}</span>
                      </div>
                    </div>
                    <div className="flex gap-1 flex-shrink-0">
                      <button onClick={() => { setEditItem(item); setModalOpen(true); }} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-400">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
                      </button>
                    </div>
                  </div>
                </Card>
              ))
          )}
        </div>
      )}

      {/* Schedule Item Modal */}
      <Modal open={modalOpen} onClose={() => { setModalOpen(false); setEditItem(null); setSelectedDate(''); }} title={editItem ? 'Editar publicação' : 'Nova publicação'} size="lg">
        <ScheduleForm
          item={editItem}
          clients={clients}
          defaultDate={selectedDate}
          currentUser={currentUser}
          onClose={() => { setModalOpen(false); setEditItem(null); setSelectedDate(''); }}
        />
      </Modal>
    </div>
  );
}

function ScheduleForm({ item, clients, defaultDate, currentUser, onClose }: {
  item: ScheduleItem | null;
  clients: Client[];
  defaultDate: string;
  currentUser: { memberId?: string; memberName?: string };
  onClose: () => void;
}) {
  const [form, setForm] = useState({
    clientId: item?.clientId || '', clientName: item?.clientName || '',
    date: item?.date || defaultDate || '', contentType: item?.contentType || 'arte_estatica',
    title: item?.title || '', description: item?.description || '',
    status: item?.status || 'planejado', publicationDate: item?.publicationDate || '',
    observations: item?.observations || '', caption: item?.caption || '',
  });
  const [saving, setSaving] = useState(false);

  const set = (key: string, value: string) => setForm((f) => ({ ...f, [key]: value }));
  const handleClientChange = (id: string) => {
    const client = clients.find((c) => c.id === id);
    set('clientId', id);
    set('clientName', client?.name || '');
  };
  const clientOptions = clients.map((c) => ({ value: c.id, label: c.name }));

  const handleSave = async () => {
    if (!form.clientId) { toast.error('Selecione o cliente'); return; }
    if (!form.date) { toast.error('Data obrigatória'); return; }
    setSaving(true);
    try {
      if (item) {
        await updateScheduleItem(item.id, form as any);
        toast.success('Publicação atualizada!');
      } else {
        await createScheduleItem(form as any, currentUser.memberId, currentUser.memberName);
        toast.success('Publicação criada!');
      }
      onClose();
    } catch {
      toast.error('Erro ao salvar.');
    }
    setSaving(false);
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Select label="Cliente *" options={clientOptions} value={form.clientId} onChange={(e) => handleClientChange(e.target.value)} placeholder="Selecionar cliente" />
        <Select label="Tipo de conteúdo" options={contentTypeOptions} value={form.contentType} onChange={(e) => set('contentType', e.target.value)} />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Input label="Data *" type="date" value={form.date} onChange={(e) => set('date', e.target.value)} />
        <Input label="Data de publicação" type="date" value={form.publicationDate} onChange={(e) => set('publicationDate', e.target.value)} />
      </div>
      <Input label="Título / Tema" placeholder="Título do conteúdo" value={form.title} onChange={(e) => set('title', e.target.value)} />
      <Textarea label="Descrição" value={form.description} onChange={(e) => set('description', e.target.value)} rows={2} />
      <Textarea label="Legenda" value={form.caption} onChange={(e) => set('caption', e.target.value)} rows={3} />
      <Select label="Status" options={statusOptions} value={form.status} onChange={(e) => set('status', e.target.value)} />
      <Textarea label="Observações" value={form.observations} onChange={(e) => set('observations', e.target.value)} rows={2} />
      <div className="flex gap-3 justify-end pt-2 border-t border-gray-100 dark:border-gray-800">
        <Button variant="outline" onClick={onClose}>Cancelar</Button>
        <Button onClick={handleSave} loading={saving}>{item ? 'Atualizar' : 'Criar'}</Button>
      </div>
    </div>
  );
}
