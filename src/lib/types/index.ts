// ============================================================
// IEM Produções Organização — TypeScript Types
// ============================================================

import { Timestamp } from 'firebase/firestore';

// ============================================================
// ENUMS
// ============================================================

export type ClientStatus = 'ativo' | 'inativo' | 'arquivado' | 'prospecto';
export type TaskStatus =
  | 'ideias'
  | 'a_fazer'
  | 'em_producao'
  | 'em_revisao'
  | 'aguardando_cliente'
  | 'aprovado'
  | 'agendado'
  | 'publicado'
  | 'concluido';

export type TaskType =
  | 'arte_estatica'
  | 'carrossel'
  | 'story'
  | 'reels'
  | 'edicao_video'
  | 'captacao'
  | 'fotografia'
  | 'trafego_pago'
  | 'roteiro'
  | 'legenda'
  | 'planejamento'
  | 'reuniao'
  | 'evento'
  | 'casamento'
  | 'outro';

export type Priority = 'baixa' | 'normal' | 'alta' | 'urgente';

export type PaymentStatus = 'previsto' | 'pendente' | 'pago' | 'atrasado' | 'cancelado';
export type FinancialType = 'receita' | 'despesa';
export type PaymentMethod = 'pix' | 'boleto' | 'cartao_credito' | 'cartao_debito' | 'transferencia' | 'dinheiro' | 'outro';

export type RevenueCategory =
  | 'mensalidade'
  | 'captacao'
  | 'edicao'
  | 'fotografia'
  | 'casamento'
  | 'evento'
  | 'trafego_pago'
  | 'arte'
  | 'outro';

export type ExpenseCategory =
  | 'equipamentos'
  | 'softwares'
  | 'transporte'
  | 'alimentacao'
  | 'freelancer'
  | 'manutencao'
  | 'internet'
  | 'anuncios'
  | 'impostos'
  | 'outro';

export type EventType =
  | 'casamento'
  | 'aniversario'
  | 'formatura'
  | 'evento_empresarial'
  | 'captacao_comercial'
  | 'ensaio'
  | 'reuniao'
  | 'outro';

export type ContentType =
  | 'arte_estatica'
  | 'carrossel'
  | 'story'
  | 'reels'
  | 'video'
  | 'foto'
  | 'texto'
  | 'outro';

// ============================================================
// CLIENT
// ============================================================

export interface ColorPalette {
  primary: string;
  secondary: string;
  accent: string;
  background: string;
}

export interface Client {
  id: string;

  // Basic info
  name: string;
  companyName?: string;
  segment?: string;
  contactPerson?: string;
  whatsapp?: string;
  email?: string;
  instagram?: string;
  address?: string;
  city?: string;
  notes?: string;
  status: ClientStatus;
  contractStartDate?: string; // ISO date string

  // Service info
  serviceType?: string;
  services?: string[];
  plan?: string;
  postsPerMonth?: number;
  reelsPerMonth?: number;
  storiesPerMonth?: number;
  capturesPerMonth?: number;
  preferredPostDays?: string[];
  contractNotes?: string;
  contractEndDate?: string;
  monthlyValue?: number;

  // Financial info
  paymentDay?: number;
  paymentMethod?: PaymentMethod;
  paymentStatus?: PaymentStatus;
  recurringPayment?: boolean;
  lateFee?: number;
  financialNotes?: string;

  // Brand identity
  logoUrl?: string;
  colorPalette?: ColorPalette;
  fonts?: string[];
  visualReferences?: string[];
  importantLinks?: string[];
  driveFolderUrl?: string;
  styleNotes?: string;

  // Metadata
  createdAt: Timestamp | string;
  updatedAt: Timestamp | string;
  archived?: boolean;
  deletedAt?: Timestamp | string;
}

// ============================================================
// TASK / DEMAND
// ============================================================

export interface ChecklistItem {
  id: string;
  text: string;
  completed: boolean;
  completedAt?: string;
}

export interface Task {
  id: string;
  title: string;
  clientId?: string;
  clientName?: string;
  description?: string;
  type: TaskType;
  status: TaskStatus;
  priority: Priority;
  responsibleId?: string;
  responsibleName?: string;
  dueDate?: string; // ISO date string
  startDate?: string;
  publicationDate?: string;
  productionDate?: string;
  approvalDate?: string;
  completedAt?: string;
  completedBy?: string;
  completionNote?: string;
  checklist?: ChecklistItem[];
  observations?: string;
  links?: string[];
  fileUrls?: string[];
  relatedValue?: number;
  recurring?: boolean;
  recurringPattern?: string;
  tags?: string[];
  scheduleId?: string;
  eventId?: string;
  // Quick task flag
  isQuickTask?: boolean;

  // Metadata
  createdAt: Timestamp | string;
  updatedAt: Timestamp | string;
  archived?: boolean;
}

// ============================================================
// SCHEDULE
// ============================================================

export interface ScheduleItem {
  id: string;
  clientId: string;
  clientName?: string;
  date: string; // ISO date string
  dayOfWeek?: string;
  contentType: ContentType;
  title?: string;
  description?: string;
  format?: string;
  caption?: string;
  status: 'planejado' | 'em_producao' | 'aprovado' | 'agendado' | 'publicado';
  productionDate?: string;
  approvalDate?: string;
  publicationDate?: string;
  responsibleId?: string;
  responsibleName?: string;
  observations?: string;
  taskId?: string; // linked task

  createdAt: Timestamp | string;
  updatedAt: Timestamp | string;
}

// ============================================================
// CALENDAR EVENT
// ============================================================

export interface CalendarEvent {
  id: string;
  title: string;
  start: string; // ISO datetime
  end?: string;
  allDay?: boolean;
  type: 'tarefa' | 'publicacao' | 'captacao' | 'reuniao' | 'casamento' | 'evento' | 'vencimento' | 'pagamento' | 'prazo';
  color?: string;
  clientId?: string;
  clientName?: string;
  taskId?: string;
  eventId?: string;
  financialId?: string;
  description?: string;

  createdAt: Timestamp | string;
}

// ============================================================
// EVENT (Weddings, Productions, etc.)
// ============================================================

export interface EventEquipment {
  id: string;
  name: string;
  checked: boolean;
}

export interface EventTeamMember {
  memberId: string;
  memberName: string;
  role?: string;
}

export interface Event {
  id: string;
  name: string;
  clientId?: string;
  clientName?: string;
  type: EventType;
  date: string; // ISO date
  startTime?: string;
  endTime?: string;
  location?: string;
  address?: string;
  mapsUrl?: string;
  totalValue?: number;
  downPayment?: number;
  remainingValue?: number;
  paymentDate?: string;
  paymentStatus?: PaymentStatus;
  team?: EventTeamMember[];
  equipment?: EventEquipment[];
  services?: string[];
  observations?: string;
  checklist?: ChecklistItem[];
  clientContact?: string;
  ceremonialContact?: string;
  deliveryDeadline?: string;

  // Alerts
  alertSent30?: boolean;
  alertSent15?: boolean;
  alertSent7?: boolean;
  alertSent1?: boolean;

  createdAt: Timestamp | string;
  updatedAt: Timestamp | string;
  archived?: boolean;
}

// ============================================================
// FINANCIAL
// ============================================================

export interface FinancialEntry {
  id: string;
  description: string;
  clientId?: string;
  clientName?: string;
  type: FinancialType;
  category: RevenueCategory | ExpenseCategory;
  amount: number;
  dueDate: string; // ISO date
  paymentDate?: string;
  paymentMethod?: PaymentMethod;
  status: PaymentStatus;
  recurring?: boolean;
  recurringDay?: number;
  recurringMonths?: number;
  observations?: string;
  receiptUrl?: string;
  relatedEventId?: string;
  relatedTaskId?: string;
  parentId?: string; // for recurring children

  createdAt: Timestamp | string;
  updatedAt: Timestamp | string;
  archived?: boolean;
}

// ============================================================
// TEAM MEMBER
// ============================================================

export interface TeamMember {
  id: string;
  name: string;
  role?: string | null;
  color?: string | null;
  avatarUrl?: string | null;
  active: boolean;

  createdAt: Timestamp | string;
}

// ============================================================
// SETTINGS
// ============================================================

export interface TaskLeadTime {
  arte_estatica: number;
  carrossel: number;
  reels: number;
  captacao: number;
  story: number;
  video: number;
}

export interface Settings {
  // Agency
  agencyName: string;
  logoUrl?: string;
  primaryColor: string;
  accentColor: string;
  currency: string;
  timezone: string;
  dateFormat: string;

  // Access
  pinEnabled: boolean;
  pin?: string;
  memberSelectorEnabled: boolean;

  // Task lead times (days before)
  taskLeadTimes: TaskLeadTime;

  // Custom
  customTaskTypes?: string[];
  customStatuses?: string[];
  customPaymentMethods?: string[];

  updatedAt: Timestamp | string;
}

// ============================================================
// ACTIVITY LOG
// ============================================================

export interface ActivityLog {
  id: string;
  action: 'create' | 'update' | 'delete' | 'archive' | 'complete' | 'reopen';
  collection: string;
  documentId: string;
  documentTitle?: string;
  changes?: Record<string, { before: unknown; after: unknown }>;
  memberId?: string;
  memberName?: string;
  timestamp: Timestamp | string;
}

// ============================================================
// NOTIFICATION
// ============================================================

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'warning' | 'error' | 'success';
  read: boolean;
  relatedId?: string;
  relatedCollection?: string;
  createdAt: Timestamp | string;
}

// ============================================================
// APP STATE
// ============================================================

export interface CurrentUser {
  memberId?: string;
  memberName?: string;
}
