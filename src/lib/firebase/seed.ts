// Firebase — Seed Demo Data
// IEM Produções Organização

import {
  collection,
  doc,
  writeBatch,
  serverTimestamp,
  getDocs,
  query,
  where,
} from 'firebase/firestore';
import { db } from './config';
import { format, addDays, addMonths, subDays } from 'date-fns';

const today = new Date();
const fmt = (d: Date) => format(d, 'yyyy-MM-dd');

export async function seedDemoData(): Promise<void> {
  if (!db) throw new Error('Firebase não configurado');
  const batch = writeBatch(db);

  // ============================================================
  // CLIENTS
  // ============================================================
  const clientIds: Record<string, string> = {
    apoio: 'demo_client_apoio',
    rural: 'demo_client_rural',
    cremosinho: 'demo_client_cremosinho',
    casavida: 'demo_client_casavida',
    casalinda: 'demo_client_casalinda',
    knupp: 'demo_client_knupp',
  };

  const clients = [
    {
      id: clientIds.apoio,
      name: 'Apoio Saúde',
      companyName: 'Apoio Saúde Materiais Médicos',
      segment: 'Materiais Médicos',
      contactPerson: 'Dr. Carlos Mendes',
      whatsapp: '(65) 99999-0001',
      email: 'contato@apoiosaudemt.com.br',
      instagram: '@apoiosaudemt',
      city: 'Cuiabá',
      status: 'ativo',
      monthlyValue: 1200,
      paymentDay: 10,
      paymentMethod: 'pix',
      paymentStatus: 'pendente',
      recurringPayment: true,
      postsPerMonth: 12,
      reelsPerMonth: 4,
      storiesPerMonth: 20,
      contractStartDate: '2026-01-01',
      archived: false,
    },
    {
      id: clientIds.rural,
      name: 'Rural Café',
      companyName: 'Rural Café Especiais',
      segment: 'Alimentação / Café',
      contactPerson: 'Ana Paula Silva',
      whatsapp: '(65) 99999-0002',
      instagram: '@ruralcafeespeciais',
      city: 'Cuiabá',
      status: 'ativo',
      monthlyValue: 980,
      paymentDay: 5,
      paymentMethod: 'pix',
      recurringPayment: true,
      postsPerMonth: 10,
      reelsPerMonth: 3,
      storiesPerMonth: 15,
      contractStartDate: '2026-02-01',
      archived: false,
    },
    {
      id: clientIds.cremosinho,
      name: 'Cremosinho',
      companyName: 'Cremosinho Sorvetes Artesanais',
      segment: 'Alimentação / Sorvetes',
      contactPerson: 'João Cremoso',
      whatsapp: '(65) 99999-0003',
      instagram: '@cremosinho',
      city: 'Várzea Grande',
      status: 'ativo',
      monthlyValue: 750,
      paymentDay: 15,
      paymentMethod: 'pix',
      recurringPayment: true,
      postsPerMonth: 8,
      reelsPerMonth: 2,
      storiesPerMonth: 12,
      contractStartDate: '2026-03-01',
      archived: false,
    },
    {
      id: clientIds.casavida,
      name: 'Casa Vida',
      companyName: 'Casa Vida Imóveis',
      segment: 'Imobiliária',
      contactPerson: 'Fernanda Vida',
      whatsapp: '(65) 99999-0004',
      instagram: '@casavidaimoveis',
      city: 'Cuiabá',
      status: 'ativo',
      monthlyValue: 1500,
      paymentDay: 20,
      paymentMethod: 'transferencia',
      recurringPayment: true,
      postsPerMonth: 15,
      reelsPerMonth: 5,
      contractStartDate: '2025-11-01',
      archived: false,
    },
    {
      id: clientIds.casalinda,
      name: 'Casa Linda Vista',
      companyName: 'Casa Linda Vista Condomínios',
      segment: 'Imobiliária',
      contactPerson: 'Roberto Barros',
      whatsapp: '(65) 99999-0005',
      instagram: '@casalindavista',
      city: 'Cuiabá',
      status: 'ativo',
      monthlyValue: 900,
      paymentDay: 25,
      paymentMethod: 'pix',
      recurringPayment: true,
      postsPerMonth: 8,
      contractStartDate: '2026-04-01',
      archived: false,
    },
    {
      id: clientIds.knupp,
      name: 'Knupp & Madaleno',
      companyName: 'Knupp & Madaleno Advogados',
      segment: 'Jurídico',
      contactPerson: 'Dr. Paulo Knupp',
      whatsapp: '(65) 99999-0006',
      instagram: '@knuppmadaleno',
      city: 'Cuiabá',
      status: 'ativo',
      monthlyValue: 1800,
      paymentDay: 1,
      paymentMethod: 'transferencia',
      recurringPayment: true,
      postsPerMonth: 12,
      contractStartDate: '2025-09-01',
      archived: false,
    },
  ];

  for (const client of clients) {
    const { id, ...data } = client;
    const ref = doc(db, 'clients', id);
    batch.set(ref, { ...data, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
  }

  // ============================================================
  // TASKS
  // ============================================================
  const tasks = [
    {
      id: 'demo_task_1',
      title: 'Criar arte de produto — Seringa Uniqmed',
      clientId: clientIds.apoio,
      clientName: 'Apoio Saúde',
      type: 'arte_estatica',
      status: 'a_fazer',
      priority: 'alta',
      dueDate: fmt(today),
      description: 'Arte para destacar seringa descartável Uniqmed 5ml',
      archived: false,
    },
    {
      id: 'demo_task_2',
      title: 'Editar Reels institucional',
      clientId: clientIds.rural,
      clientName: 'Rural Café',
      type: 'reels',
      status: 'em_producao',
      priority: 'normal',
      dueDate: fmt(today),
      description: 'Editar reels mostrando o processo de torra do café especial',
      archived: false,
    },
    {
      id: 'demo_task_3',
      title: 'Publicar Story de novos sabores',
      clientId: clientIds.cremosinho,
      clientName: 'Cremosinho',
      type: 'story',
      status: 'agendado',
      priority: 'normal',
      dueDate: fmt(today),
      publicationDate: fmt(today),
      archived: false,
    },
    {
      id: 'demo_task_4',
      title: 'Criar slide 3 do carrossel',
      clientId: clientIds.casavida,
      clientName: 'Casa Vida',
      type: 'carrossel',
      status: 'em_producao',
      priority: 'alta',
      dueDate: fmt(today),
      description: 'Carrossel de lançamento de apartamentos no bairro CPA',
      archived: false,
    },
    {
      id: 'demo_task_5',
      title: 'Criar post de dica jurídica',
      clientId: clientIds.knupp,
      clientName: 'Knupp & Madaleno',
      type: 'arte_estatica',
      status: 'a_fazer',
      priority: 'normal',
      dueDate: fmt(addDays(today, 1)),
      archived: false,
    },
    {
      id: 'demo_task_6',
      title: 'Captação de fotos do espaço',
      clientId: clientIds.casalinda,
      clientName: 'Casa Linda Vista',
      type: 'captacao',
      status: 'a_fazer',
      priority: 'alta',
      dueDate: fmt(addDays(today, 2)),
      archived: false,
    },
    {
      id: 'demo_task_7',
      title: 'Edição de vídeo tour virtual',
      clientId: clientIds.casavida,
      clientName: 'Casa Vida',
      type: 'edicao_video',
      status: 'em_revisao',
      priority: 'urgente',
      dueDate: fmt(subDays(today, 1)),
      description: 'Tour virtual do apartamento modelo',
      archived: false,
    },
    {
      id: 'demo_task_8',
      title: 'Legenda para post de café especial',
      clientId: clientIds.rural,
      clientName: 'Rural Café',
      type: 'legenda',
      status: 'concluido',
      priority: 'normal',
      dueDate: fmt(subDays(today, 2)),
      completedAt: new Date().toISOString(),
      archived: false,
    },
  ];

  for (const task of tasks) {
    const { id, ...data } = task;
    const ref = doc(db, 'tasks', id);
    batch.set(ref, { ...data, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
  }

  // ============================================================
  // FINANCIAL ENTRIES
  // ============================================================
  const financials = [
    {
      id: 'demo_fin_1',
      description: 'Mensalidade Apoio Saúde — Julho/2026',
      clientId: clientIds.apoio,
      clientName: 'Apoio Saúde',
      type: 'receita',
      category: 'mensalidade',
      amount: 1200,
      dueDate: fmt(today),
      status: 'pendente',
      paymentMethod: 'pix',
      recurring: true,
      archived: false,
    },
    {
      id: 'demo_fin_2',
      description: 'Mensalidade Rural Café — Julho/2026',
      clientId: clientIds.rural,
      clientName: 'Rural Café',
      type: 'receita',
      category: 'mensalidade',
      amount: 980,
      dueDate: fmt(addDays(today, 5)),
      status: 'previsto',
      paymentMethod: 'pix',
      recurring: true,
      archived: false,
    },
    {
      id: 'demo_fin_3',
      description: 'Mensalidade Casa Vida — Julho/2026',
      clientId: clientIds.casavida,
      clientName: 'Casa Vida',
      type: 'receita',
      category: 'mensalidade',
      amount: 1500,
      dueDate: fmt(addDays(today, 10)),
      status: 'previsto',
      paymentMethod: 'transferencia',
      recurring: true,
      archived: false,
    },
    {
      id: 'demo_fin_4',
      description: 'Mensalidade Knupp & Madaleno — Julho/2026',
      clientId: clientIds.knupp,
      clientName: 'Knupp & Madaleno',
      type: 'receita',
      category: 'mensalidade',
      amount: 1800,
      dueDate: fmt(subDays(today, 23)),
      paymentDate: fmt(subDays(today, 23)),
      status: 'pago',
      paymentMethod: 'transferencia',
      recurring: true,
      archived: false,
    },
    {
      id: 'demo_fin_5',
      description: 'Assinatura Adobe Creative Cloud',
      type: 'despesa',
      category: 'softwares',
      amount: 349.90,
      dueDate: fmt(addDays(today, 3)),
      status: 'pendente',
      paymentMethod: 'cartao_credito',
      recurring: true,
      archived: false,
    },
    {
      id: 'demo_fin_6',
      description: 'Internet fibra — escritório',
      type: 'despesa',
      category: 'internet',
      amount: 199,
      dueDate: fmt(addDays(today, 8)),
      status: 'pendente',
      recurring: true,
      archived: false,
    },
  ];

  for (const entry of financials) {
    const { id, ...data } = entry;
    const ref = doc(db, 'financialEntries', id);
    batch.set(ref, { ...data, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
  }

  // ============================================================
  // EVENTS
  // ============================================================
  const events = [
    {
      id: 'demo_event_1',
      name: 'Casamento Ana e Júlia',
      clientName: 'Ana e Júlia',
      type: 'casamento',
      date: fmt(addDays(today, 15)),
      startTime: '15:00',
      endTime: '23:00',
      location: 'Espaço Villa Jardins',
      address: 'Av. das Flores, 1200, Cuiabá-MT',
      totalValue: 4500,
      downPayment: 2250,
      remainingValue: 2250,
      paymentStatus: 'pendente',
      services: ['Filmagem', 'Fotografia', 'Teaser'],
      checklist: [
        { id: 'c1', text: 'Confirmar horário', completed: true },
        { id: 'c2', text: 'Confirmar local', completed: true },
        { id: 'c3', text: 'Confirmar equipe', completed: false },
        { id: 'c4', text: 'Carregar baterias', completed: false },
        { id: 'c5', text: 'Separar cartões de memória', completed: false },
        { id: 'c6', text: 'Separar câmeras', completed: false },
        { id: 'c7', text: 'Separar drone', completed: false },
      ],
      deliveryDeadline: fmt(addDays(today, 60)),
      archived: false,
    },
    {
      id: 'demo_event_2',
      name: 'Captação Institucional — Apoio Saúde',
      clientId: clientIds.apoio,
      clientName: 'Apoio Saúde',
      type: 'captacao_comercial',
      date: fmt(addDays(today, 7)),
      startTime: '08:00',
      endTime: '12:00',
      location: 'Sede Apoio Saúde',
      address: 'Rua Médica, 500, Cuiabá-MT',
      totalValue: 800,
      paymentStatus: 'previsto',
      services: ['Filmagem', 'Fotografia produto'],
      archived: false,
    },
  ];

  for (const event of events) {
    const { id, ...data } = event;
    const ref = doc(db, 'events', id);
    batch.set(ref, { ...data, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
  }

  // ============================================================
  // TEAM MEMBERS
  // ============================================================
  const members = [
    { id: 'demo_member_iago', name: 'Iago', role: 'Diretor / Editor', color: '#f97316', active: true },
    { id: 'demo_member_socio', name: 'Sócio', role: 'Gestão', color: '#3b82f6', active: true },
    { id: 'demo_member_designer', name: 'Designer', role: 'Designer', color: '#8b5cf6', active: true },
    { id: 'demo_member_editor', name: 'Editor', role: 'Editor de Vídeo', color: '#10b981', active: true },
  ];

  for (const member of members) {
    const { id, ...data } = member;
    const ref = doc(db, 'teamMembers', id);
    batch.set(ref, { ...data, createdAt: serverTimestamp() });
  }

  await batch.commit();
}

// ============================================================
// DELETE ALL DEMO DATA
// ============================================================

const DEMO_PREFIXES = ['demo_client_', 'demo_task_', 'demo_fin_', 'demo_event_', 'demo_member_'];

export async function deleteDemoData(): Promise<void> {
  if (!db) throw new Error('Firebase não configurado');
  const collections = ['clients', 'tasks', 'financialEntries', 'events', 'teamMembers'];
  const batch = writeBatch(db);

  for (const col of collections) {
    const snap = await getDocs(collection(db, col));
    snap.docs.forEach((d) => {
      if (DEMO_PREFIXES.some((prefix) => d.id.startsWith(prefix))) {
        batch.delete(d.ref);
      }
    });
  }

  await batch.commit();
}
