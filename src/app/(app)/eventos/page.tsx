'use client';

import React, { useState, useEffect } from 'react';
import {
  Star, Plus, Search, Calendar, Clock, MapPin, DollarSign,
  CheckCircle2, Circle, Edit, Archive, Phone, Users,
  ChevronDown, ChevronRight, AlertTriangle,
} from 'lucide-react';
import { Event, EventType, ChecklistItem } from '@/lib/types';
import { subscribeToEvents, createEvent, updateEvent, archiveEvent } from '@/lib/firebase/events';
import {
  Button, Card, Badge, Modal, Input, Select, Textarea,
  ConfirmDialog, LoadingSpinner, EmptyState,
} from '@/components/ui';
import { formatDate, formatCurrency, paymentStatusColors, paymentStatusLabels, eventTypeLabels, isOverdue } from '@/lib/utils';
import { useApp } from '@/lib/context/AppContext';
import toast from 'react-hot-toast';
import { format, differenceInDays, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';

const eventTypeOptions = Object.entries(eventTypeLabels).map(([value, label]) => ({ value, label }));

const defaultChecklist: ChecklistItem[] = [
  { id: 'c1', text: 'Confirmar horário', completed: false },
  { id: 'c2', text: 'Confirmar local', completed: false },
  { id: 'c3', text: 'Confirmar equipe', completed: false },
  { id: 'c4', text: 'Carregar baterias', completed: false },
  { id: 'c5', text: 'Separar cartões de memória', completed: false },
  { id: 'c6', text: 'Separar câmeras', completed: false },
  { id: 'c7', text: 'Separar microfones', completed: false },
  { id: 'c8', text: 'Separar drone', completed: false },
  { id: 'c9', text: 'Fazer backup', completed: false },
  { id: 'c10', text: 'Criar projeto de edição', completed: false },
  { id: 'c11', text: 'Entregar teaser', completed: false },
  { id: 'c12', text: 'Entregar vídeo final', completed: false },
];

const eventTypeColors: Record<string, string> = {
  casamento: 'bg-pink-100 text-pink-700 dark:bg-pink-900/40 dark:text-pink-300',
  aniversario: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-300',
  formatura: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
  evento_empresarial: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
  captacao_comercial: 'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300',
  ensaio: 'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300',
  reuniao: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/40 dark:text-cyan-300',
  outro: 'bg-gray-100 text-gray-600',
};

export default function EventosPage() {
  const { currentUser, isConfigured } = useApp();
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('');
  const [view, setView] = useState<'upcoming' | 'all' | 'past'>('upcoming');
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [detailEvent, setDetailEvent] = useState<Event | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<Event | null>(null);

  useEffect(() => {
    if (!isConfigured) { setLoading(false); return; }
    const unsub = subscribeToEvents((e) => { setEvents(e); setLoading(false); });
    return unsub;
  }, [isConfigured]);

  const today = format(new Date(), 'yyyy-MM-dd');

  const filtered = events.filter((e) => {
    if (search && !e.name.toLowerCase().includes(search.toLowerCase()) &&
        !e.clientName?.toLowerCase().includes(search.toLowerCase())) return false;
    if (filterType && e.type !== filterType) return false;
    if (view === 'upcoming' && e.date < today) return false;
    if (view === 'past' && e.date >= today) return false;
    return true;
  }).sort((a, b) => view === 'past' ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date));

  const handleArchive = async () => {
    if (!archiveTarget) return;
    try {
      await archiveEvent(archiveTarget.id);
      toast.success('Evento arquivado.');
      setArchiveTarget(null);
    } catch {
      toast.error('Erro ao arquivar.');
    }
  };

  const toggleChecklistItem = async (event: Event, itemId: string) => {
    const newChecklist = event.checklist?.map((item) =>
      item.id === itemId ? { ...item, completed: !item.completed } : item
    );
    try {
      await updateEvent(event.id, { checklist: newChecklist });
    } catch {
      toast.error('Erro ao atualizar checklist.');
    }
  };

  if (loading) return <LoadingSpinner className="h-96" />;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Eventos</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            {events.filter((e) => e.date >= today).length} próximos · {events.length} total
          </p>
        </div>
        <Button onClick={() => { setSelectedEvent(null); setModalOpen(true); }}>
          <Plus className="w-4 h-4" />
          Novo evento
        </Button>
      </div>

      {/* Toolbar */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex items-center gap-1 bg-gray-100 dark:bg-gray-800 rounded-lg p-1">
          {[
            { id: 'upcoming', label: 'Próximos' },
            { id: 'all', label: 'Todos' },
            { id: 'past', label: 'Realizados' },
          ].map((v) => (
            <button key={v.id} onClick={() => setView(v.id as any)} className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${view === v.id ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm' : 'text-gray-500'}`}>
              {v.label}
            </button>
          ))}
        </div>
        <div className="relative flex-1 min-w-[150px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input type="text" placeholder="Buscar eventos..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-full pl-9 pr-4 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 focus:outline-none" />
        </div>
        <select value={filterType} onChange={(e) => setFilterType(e.target.value)} className="text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 focus:outline-none">
          <option value="">Tipo</option>
          {eventTypeOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      </div>

      {/* Events grid */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={<Star className="w-8 h-8" />}
          title="Nenhum evento encontrado"
          description="Adicione casamentos, captações e outros eventos."
          action={<Button onClick={() => setModalOpen(true)} size="sm"><Plus className="w-4 h-4" />Novo evento</Button>}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((event) => {
            const daysUntil = differenceInDays(parseISO(event.date), new Date());
            const isPast = event.date < today;
            const checklistTotal = event.checklist?.length || 0;
            const checklistDone = event.checklist?.filter((i) => i.completed).length || 0;

            return (
              <Card key={event.id} hover onClick={() => setDetailEvent(event)} className={`border-l-4 ${
                isPast ? 'border-l-gray-300 opacity-80' :
                daysUntil <= 1 ? 'border-l-red-400' :
                daysUntil <= 7 ? 'border-l-orange-400' :
                'border-l-purple-400'
              }`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    {/* Alert badge */}
                    {!isPast && daysUntil <= 7 && (
                      <div className="flex items-center gap-1 mb-2">
                        <AlertTriangle className="w-3 h-3 text-orange-500" />
                        <span className="text-xs font-medium text-orange-600">
                          {daysUntil === 0 ? 'Hoje!' : daysUntil === 1 ? 'Amanhã!' : `Em ${daysUntil} dias`}
                        </span>
                      </div>
                    )}
                    <h3 className="text-sm font-semibold text-gray-900 dark:text-white">{event.name}</h3>
                    {event.clientName && <p className="text-xs text-gray-500 mt-0.5">{event.clientName}</p>}
                    <div className="flex items-center gap-3 mt-2 text-xs text-gray-500 flex-wrap">
                      <span className="flex items-center gap-1"><Calendar className="w-3 h-3" />{formatDate(event.date)}</span>
                      {event.startTime && <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{event.startTime}{event.endTime && ` - ${event.endTime}`}</span>}
                      {event.location && <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{event.location}</span>}
                    </div>
                    <div className="flex items-center gap-2 mt-3 flex-wrap">
                      <Badge className={eventTypeColors[event.type] || 'bg-gray-100 text-gray-600'}>{eventTypeLabels[event.type]}</Badge>
                      {event.totalValue && (
                        <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">{formatCurrency(event.totalValue)}</span>
                      )}
                      {event.paymentStatus && (
                        <Badge className={paymentStatusColors[event.paymentStatus]}>{paymentStatusLabels[event.paymentStatus]}</Badge>
                      )}
                      {checklistTotal > 0 && (
                        <span className="text-xs text-gray-400">{checklistDone}/{checklistTotal} itens</span>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-1 flex-shrink-0" onClick={(e) => e.stopPropagation()}>
                    <button onClick={() => { setSelectedEvent(event); setModalOpen(true); }} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-400"><Edit className="w-4 h-4" /></button>
                    <button onClick={() => setArchiveTarget(event)} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-400"><Archive className="w-4 h-4" /></button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Detail modal */}
      {detailEvent && (
        <Modal open={!!detailEvent} onClose={() => setDetailEvent(null)} title={detailEvent.name} size="xl">
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-4">
              <div><p className="text-xs text-gray-400">Data</p><p className="text-sm font-medium text-gray-900 dark:text-white">{formatDate(detailEvent.date)}</p></div>
              <div><p className="text-xs text-gray-400">Horário</p><p className="text-sm font-medium text-gray-900 dark:text-white">{detailEvent.startTime || '—'}{detailEvent.endTime && ` - ${detailEvent.endTime}`}</p></div>
              <div><p className="text-xs text-gray-400">Local</p><p className="text-sm font-medium text-gray-900 dark:text-white">{detailEvent.location || '—'}</p></div>
              <div><p className="text-xs text-gray-400">Tipo</p><p className="text-sm font-medium text-gray-900 dark:text-white">{eventTypeLabels[detailEvent.type]}</p></div>
              <div><p className="text-xs text-gray-400">Valor total</p><p className="text-sm font-bold text-green-600">{formatCurrency(detailEvent.totalValue)}</p></div>
              <div><p className="text-xs text-gray-400">Valor pendente</p><p className="text-sm font-bold text-yellow-600">{formatCurrency(detailEvent.remainingValue)}</p></div>
            </div>

            {detailEvent.checklist && detailEvent.checklist.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-2">Checklist</h3>
                <div className="space-y-2">
                  {detailEvent.checklist.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => toggleChecklistItem(detailEvent, item.id)}
                      className="flex items-center gap-3 w-full text-left p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                    >
                      {item.completed ? (
                        <CheckCircle2 className="w-5 h-5 text-green-500 flex-shrink-0" />
                      ) : (
                        <Circle className="w-5 h-5 text-gray-300 flex-shrink-0" />
                      )}
                      <span className={`text-sm ${item.completed ? 'line-through text-gray-400' : 'text-gray-700 dark:text-gray-300'}`}>
                        {item.text}
                      </span>
                    </button>
                  ))}
                </div>
                <div className="mt-2 text-xs text-gray-400">
                  {detailEvent.checklist.filter((i) => i.completed).length} de {detailEvent.checklist.length} concluídos
                </div>
              </div>
            )}

            {detailEvent.observations && (
              <div>
                <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-1">Observações</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">{detailEvent.observations}</p>
              </div>
            )}
          </div>
        </Modal>
      )}

      {/* Create/Edit Modal */}
      <EventModal
        open={modalOpen}
        onClose={() => { setModalOpen(false); setSelectedEvent(null); }}
        event={selectedEvent}
        currentUser={currentUser}
      />

      <ConfirmDialog
        open={!!archiveTarget}
        onClose={() => setArchiveTarget(null)}
        onConfirm={handleArchive}
        title="Arquivar evento?"
        message={`"${archiveTarget?.name}" será arquivado.`}
        confirmLabel="Arquivar"
        variant="danger"
      />
    </div>
  );
}

// ============================================================
// EVENT MODAL
// ============================================================

function EventModal({ open, onClose, event, currentUser }: {
  open: boolean;
  onClose: () => void;
  event: Event | null;
  currentUser: { memberId?: string; memberName?: string };
}) {
  const [form, setForm] = useState({
    name: '', clientName: '', type: 'casamento', date: '', startTime: '', endTime: '',
    location: '', address: '', totalValue: '', downPayment: '', paymentStatus: 'pendente',
    observations: '', deliveryDeadline: '', clientContact: '',
  });
  const [checklist, setChecklist] = useState<ChecklistItem[]>(defaultChecklist);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (event) {
      setForm({
        name: event.name || '', clientName: event.clientName || '', type: event.type || 'casamento',
        date: event.date || '', startTime: event.startTime || '', endTime: event.endTime || '',
        location: event.location || '', address: event.address || '',
        totalValue: String(event.totalValue || ''), downPayment: String(event.downPayment || ''),
        paymentStatus: event.paymentStatus || 'pendente', observations: event.observations || '',
        deliveryDeadline: event.deliveryDeadline || '', clientContact: event.clientContact || '',
      });
      setChecklist(event.checklist || defaultChecklist);
    } else {
      setForm({ name: '', clientName: '', type: 'casamento', date: '', startTime: '', endTime: '', location: '', address: '', totalValue: '', downPayment: '', paymentStatus: 'pendente', observations: '', deliveryDeadline: '', clientContact: '' });
      setChecklist(defaultChecklist.map((i) => ({ ...i, completed: false })));
    }
  }, [event, open]);

  const set = (key: string, value: string) => setForm((f) => ({ ...f, [key]: value }));

  const handleSave = async () => {
    if (!form.name.trim()) { toast.error('Nome do evento obrigatório'); return; }
    if (!form.date) { toast.error('Data obrigatória'); return; }
    setSaving(true);
    try {
      const totalValue = parseFloat(form.totalValue) || 0;
      const downPayment = parseFloat(form.downPayment) || 0;
      const data: any = {
        ...form,
        totalValue,
        downPayment,
        remainingValue: totalValue - downPayment,
        checklist,
      };
      if (event) {
        await updateEvent(event.id, data, currentUser.memberId, currentUser.memberName);
        toast.success('Evento atualizado!');
      } else {
        await createEvent(data, currentUser.memberId, currentUser.memberName);
        toast.success('Evento criado!');
      }
      onClose();
    } catch {
      toast.error('Erro ao salvar evento.');
    }
    setSaving(false);
  };

  const paymentStatusOptions = [
    { value: 'previsto', label: 'Previsto' },
    { value: 'pendente', label: 'Pendente' },
    { value: 'pago', label: 'Pago' },
    { value: 'atrasado', label: 'Atrasado' },
  ];

  return (
    <Modal open={open} onClose={onClose} title={event ? 'Editar evento' : 'Novo evento'} size="xl">
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input label="Nome do evento *" placeholder="Casamento Ana e Júlia" value={form.name} onChange={(e) => set('name', e.target.value)} />
          <Input label="Cliente" placeholder="Nome do cliente" value={form.clientName} onChange={(e) => set('clientName', e.target.value)} />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Select label="Tipo" options={eventTypeOptions} value={form.type} onChange={(e) => set('type', e.target.value)} />
          <Input label="Data *" type="date" value={form.date} onChange={(e) => set('date', e.target.value)} />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input label="Horário início" type="time" value={form.startTime} onChange={(e) => set('startTime', e.target.value)} />
          <Input label="Horário fim" type="time" value={form.endTime} onChange={(e) => set('endTime', e.target.value)} />
        </div>
        <Input label="Local" placeholder="Nome do espaço/local" value={form.location} onChange={(e) => set('location', e.target.value)} />
        <Input label="Endereço" placeholder="Rua, número, cidade" value={form.address} onChange={(e) => set('address', e.target.value)} />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Input label="Valor total (R$)" type="number" value={form.totalValue} onChange={(e) => set('totalValue', e.target.value)} />
          <Input label="Entrada (R$)" type="number" value={form.downPayment} onChange={(e) => set('downPayment', e.target.value)} />
          <Select label="Status pagamento" options={paymentStatusOptions} value={form.paymentStatus} onChange={(e) => set('paymentStatus', e.target.value)} />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input label="Contato do cliente" value={form.clientContact} onChange={(e) => set('clientContact', e.target.value)} />
          <Input label="Prazo de entrega" type="date" value={form.deliveryDeadline} onChange={(e) => set('deliveryDeadline', e.target.value)} />
        </div>
        <Textarea label="Observações" value={form.observations} onChange={(e) => set('observations', e.target.value)} rows={2} />

        <div className="flex gap-3 justify-end pt-2 border-t border-gray-100 dark:border-gray-800">
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button onClick={handleSave} loading={saving}>
            {event ? 'Atualizar' : 'Criar evento'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
