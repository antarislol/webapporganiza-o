// Utility functions for IEM Produções Organização

import { format, formatDistance, isToday, isBefore, startOfDay, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { TaskStatus, Priority, TaskType, PaymentStatus, EventType } from '../types';

// ============================================================
// DATE UTILITIES
// ============================================================

export function formatDate(date: string | Date | undefined | null): string {
  if (!date) return '—';
  try {
    const d = typeof date === 'string' ? parseISO(date) : date;
    return format(d, 'dd/MM/yyyy', { locale: ptBR });
  } catch {
    return '—';
  }
}

export function formatDateTime(date: string | Date | undefined | null): string {
  if (!date) return '—';
  try {
    const d = typeof date === 'string' ? parseISO(date) : date;
    return format(d, "dd/MM/yyyy 'às' HH:mm", { locale: ptBR });
  } catch {
    return '—';
  }
}

export function formatRelativeDate(date: string | Date | undefined | null): string {
  if (!date) return '—';
  try {
    const d = typeof date === 'string' ? parseISO(date) : date;
    return formatDistance(d, new Date(), { addSuffix: true, locale: ptBR });
  } catch {
    return '—';
  }
}

export function formatDayMonth(date: string | Date | undefined | null): string {
  if (!date) return '—';
  try {
    const d = typeof date === 'string' ? parseISO(date) : date;
    return format(d, "d 'de' MMMM", { locale: ptBR });
  } catch {
    return '—';
  }
}

export function formatMonthYear(date: string | Date | undefined | null): string {
  if (!date) return '—';
  try {
    const d = typeof date === 'string' ? parseISO(date) : date;
    return format(d, "MMMM 'de' yyyy", { locale: ptBR });
  } catch {
    return '—';
  }
}

export function getTodayISO(): string {
  return format(new Date(), 'yyyy-MM-dd');
}

export function isOverdue(dueDate: string | undefined | null): boolean {
  if (!dueDate) return false;
  const due = parseISO(dueDate);
  const today = startOfDay(new Date());
  return isBefore(due, today) && !isToday(due);
}

export function isDueToday(dueDate: string | undefined | null): boolean {
  if (!dueDate) return false;
  return isToday(parseISO(dueDate));
}

// ============================================================
// CURRENCY
// ============================================================

export function formatCurrency(value: number | undefined | null): string {
  if (value === undefined || value === null) return 'R$ 0,00';
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
}

// ============================================================
// TASK STATUS
// ============================================================

export const taskStatusLabels: Record<TaskStatus, string> = {
  ideias: 'Ideias',
  a_fazer: 'A Fazer',
  em_producao: 'Em Produção',
  em_revisao: 'Em Revisão',
  aguardando_cliente: 'Aguardando Cliente',
  aprovado: 'Aprovado',
  agendado: 'Agendado',
  publicado: 'Publicado',
  concluido: 'Concluído',
};

export const taskStatusColors: Record<TaskStatus, string> = {
  ideias: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
  a_fazer: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
  em_producao: 'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300',
  em_revisao: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-300',
  aguardando_cliente: 'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300',
  aprovado: 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300',
  agendado: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/40 dark:text-cyan-300',
  publicado: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
  concluido: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400',
};

// ============================================================
// PRIORITY
// ============================================================

export const priorityLabels: Record<Priority, string> = {
  baixa: 'Baixa',
  normal: 'Normal',
  alta: 'Alta',
  urgente: 'Urgente',
};

export const priorityColors: Record<Priority, string> = {
  baixa: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400',
  normal: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
  alta: 'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300',
  urgente: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300',
};

export const priorityBorderColors: Record<Priority, string> = {
  baixa: 'border-l-gray-300',
  normal: 'border-l-blue-400',
  alta: 'border-l-orange-400',
  urgente: 'border-l-red-500',
};

// ============================================================
// TASK TYPE
// ============================================================

export const taskTypeLabels: Record<TaskType, string> = {
  arte_estatica: 'Arte Estática',
  carrossel: 'Carrossel',
  story: 'Story',
  reels: 'Reels',
  edicao_video: 'Edição de Vídeo',
  captacao: 'Captação',
  fotografia: 'Fotografia',
  trafego_pago: 'Tráfego Pago',
  roteiro: 'Roteiro',
  legenda: 'Legenda',
  planejamento: 'Planejamento',
  reuniao: 'Reunião',
  evento: 'Evento',
  casamento: 'Casamento',
  outro: 'Outro',
};

// ============================================================
// PAYMENT STATUS
// ============================================================

export const paymentStatusLabels: Record<PaymentStatus, string> = {
  previsto: 'Previsto',
  pendente: 'Pendente',
  pago: 'Pago',
  atrasado: 'Atrasado',
  cancelado: 'Cancelado',
};

export const paymentStatusColors: Record<PaymentStatus, string> = {
  previsto: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
  pendente: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-300',
  pago: 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300',
  atrasado: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300',
  cancelado: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400',
};

// ============================================================
// EVENT TYPE
// ============================================================

export const eventTypeLabels: Record<EventType, string> = {
  casamento: 'Casamento',
  aniversario: 'Aniversário',
  formatura: 'Formatura',
  evento_empresarial: 'Evento Empresarial',
  captacao_comercial: 'Captação Comercial',
  ensaio: 'Ensaio',
  reuniao: 'Reunião',
  outro: 'Outro',
};

// ============================================================
// MISC
// ============================================================

export function getInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

export function generateId(): string {
  return Math.random().toString(36).substr(2, 9) + Date.now().toString(36);
}

export function pluralize(count: number, singular: string, plural: string): string {
  return count === 1 ? `${count} ${singular}` : `${count} ${plural}`;
}

export function capitalizeFirst(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

export function truncate(str: string, maxLength: number): string {
  if (str.length <= maxLength) return str;
  return str.slice(0, maxLength) + '...';
}
