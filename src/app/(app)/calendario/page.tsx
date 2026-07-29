'use client';

import React, { useState, useEffect } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from 'lucide-react';
import { Task, FinancialEntry, Event } from '@/lib/types';
import { subscribeToAllTasks } from '@/lib/firebase/tasks';
import { subscribeToFinancialEntries } from '@/lib/firebase/financial';
import { subscribeToEvents } from '@/lib/firebase/events';
import { Card, Badge, LoadingSpinner } from '@/components/ui';
import { taskTypeLabels, formatDate, formatCurrency } from '@/lib/utils';
import { useApp } from '@/lib/context/AppContext';
import {
  format, startOfMonth, endOfMonth, eachDayOfInterval, getDay,
  addMonths, subMonths, isToday, parseISO,
} from 'date-fns';
import { ptBR } from 'date-fns/locale';

type CalItem = {
  id: string;
  title: string;
  type: 'task' | 'payment' | 'event';
  color: string;
  date: string;
  time?: string;
};

export default function CalendarioPage() {
  const { isConfigured } = useApp();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [financials, setFinancials] = useState<FinancialEntry[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [filter, setFilter] = useState<string[]>(['task', 'payment', 'event']);

  useEffect(() => {
    if (!isConfigured) { setLoading(false); return; }
    let loaded = 0;
    const check = () => { loaded++; if (loaded >= 3) setLoading(false); };
    const unsubs = [
      subscribeToAllTasks((t) => { setTasks(t); check(); }),
      subscribeToFinancialEntries((f) => { setFinancials(f); check(); }),
      subscribeToEvents((e) => { setEvents(e); check(); }),
    ];
    return () => unsubs.forEach((u) => u());
  }, [isConfigured]);

  const allItems: CalItem[] = [
    ...tasks.filter((t) => t.dueDate).map((t) => ({
      id: t.id,
      title: `${t.clientName ? t.clientName + ' — ' : ''}${t.title}`,
      type: 'task' as const,
      color: t.priority === 'urgente' ? '#ef4444' : t.priority === 'alta' ? '#f97316' : '#3b82f6',
      date: t.dueDate!,
    })),
    ...financials.filter((f) => f.dueDate).map((f) => ({
      id: f.id,
      title: `💰 ${f.description}`,
      type: 'payment' as const,
      color: f.status === 'pago' ? '#22c55e' : f.status === 'atrasado' ? '#ef4444' : '#eab308',
      date: f.dueDate,
    })),
    ...events.filter((e) => e.date).map((e) => ({
      id: e.id,
      title: `⭐ ${e.name}`,
      type: 'event' as const,
      color: '#8b5cf6',
      date: e.date,
      time: e.startTime,
    })),
  ].filter((item) => filter.includes(item.type));

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const monthDays = eachDayOfInterval({ start: monthStart, end: monthEnd });
  const startPad = getDay(monthStart);

  const getItemsForDate = (date: string) => allItems.filter((i) => i.date === date);
  const selectedItems = selectedDate ? getItemsForDate(selectedDate) : [];

  if (loading) return <LoadingSpinner className="h-96" />;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Calendário</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">{allItems.length} eventos no período</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setCurrentMonth((m) => subMonths(m, 1))} className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800">
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-sm font-medium text-gray-900 dark:text-white capitalize min-w-[160px] text-center">
            {format(currentMonth, "MMMM 'de' yyyy", { locale: ptBR })}
          </span>
          <button onClick={() => setCurrentMonth((m) => addMonths(m, 1))} className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800">
            <ChevronRight className="w-4 h-4" />
          </button>
          <button onClick={() => setCurrentMonth(new Date())} className="px-3 py-1.5 text-xs rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800">
            Hoje
          </button>
        </div>
      </div>

      {/* Filter pills */}
      <div className="flex gap-2 flex-wrap">
        {[
          { id: 'task', label: '📋 Tarefas', color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300' },
          { id: 'payment', label: '💰 Pagamentos', color: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-300' },
          { id: 'event', label: '⭐ Eventos', color: 'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300' },
        ].map((f) => (
          <button
            key={f.id}
            onClick={() => setFilter((prev) => prev.includes(f.id) ? prev.filter((p) => p !== f.id) : [...prev, f.id])}
            className={`px-3 py-1 rounded-full text-xs font-medium transition-all ${filter.includes(f.id) ? f.color : 'bg-gray-100 text-gray-400 dark:bg-gray-800'}`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="flex gap-4 flex-col lg:flex-row">
        {/* Calendar */}
        <div className="flex-1">
          <Card padding="none">
            <div className="grid grid-cols-7 border-b border-gray-200 dark:border-gray-800">
              {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map((d) => (
                <div key={d} className="py-2 text-center text-xs font-medium text-gray-500">{d}</div>
              ))}
            </div>
            <div className="grid grid-cols-7">
              {Array.from({ length: startPad }).map((_, i) => (
                <div key={`pad-${i}`} className="min-h-[90px] border-b border-r border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/50" />
              ))}
              {monthDays.map((day) => {
                const dateStr = format(day, 'yyyy-MM-dd');
                const dayItems = getItemsForDate(dateStr);
                const today = isToday(day);
                const selected = selectedDate === dateStr;
                return (
                  <div
                    key={dateStr}
                    onClick={() => setSelectedDate(selected ? null : dateStr)}
                    className={`min-h-[90px] border-b border-r border-gray-100 dark:border-gray-800 p-1.5 cursor-pointer transition-colors ${
                      selected ? 'bg-orange-50 dark:bg-orange-900/20 ring-2 ring-inset ring-orange-400' :
                      today ? 'bg-orange-50/50 dark:bg-orange-900/10' :
                      'hover:bg-gray-50 dark:hover:bg-gray-800/50'
                    }`}
                  >
                    <span className={`text-xs font-medium w-6 h-6 flex items-center justify-center rounded-full ${today ? 'bg-orange-500 text-white' : 'text-gray-500'}`}>
                      {format(day, 'd')}
                    </span>
                    <div className="space-y-0.5 mt-1">
                      {dayItems.slice(0, 3).map((item) => (
                        <div
                          key={item.id}
                          className="text-[10px] truncate px-1 py-0.5 rounded text-white font-medium"
                          style={{ backgroundColor: item.color + 'CC' }}
                        >
                          {item.title}
                        </div>
                      ))}
                      {dayItems.length > 3 && (
                        <span className="text-[10px] text-gray-400">+{dayItems.length - 3}</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>

        {/* Day detail sidebar */}
        {selectedDate && (
          <div className="lg:w-72 flex-shrink-0">
            <Card>
              <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">
                {format(parseISO(selectedDate), "d 'de' MMMM", { locale: ptBR })}
              </h3>
              {selectedItems.length === 0 ? (
                <p className="text-sm text-gray-400 text-center py-4">Nenhum item nesta data</p>
              ) : (
                <div className="space-y-2">
                  {selectedItems.map((item) => (
                    <div key={item.id} className="flex items-start gap-2 p-2 bg-gray-50 dark:bg-gray-800 rounded-lg">
                      <div className="w-3 h-3 rounded-full mt-0.5 flex-shrink-0" style={{ backgroundColor: item.color }} />
                      <p className="text-xs text-gray-700 dark:text-gray-300">{item.title}</p>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
