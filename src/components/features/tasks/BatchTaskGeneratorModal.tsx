import React, { useState, useEffect } from 'react';
import { Client, Task, TaskStatus } from '@/lib/types';
import { createTask } from '@/lib/firebase/tasks';
import { Modal, Input, Select, Button } from '@/components/ui';
import toast from 'react-hot-toast';

interface BatchTaskGeneratorModalProps {
  open: boolean;
  onClose: () => void;
  clients: Client[];
  currentUser: { memberId?: string; memberName?: string };
}

export function BatchTaskGeneratorModal({ open, onClose, clients, currentUser }: BatchTaskGeneratorModalProps) {
  const [clientId, setClientId] = useState('');
  const [clientName, setClientName] = useState('');
  
  // Format current month (e.g. 2026-08)
  const currentMonth = new Date().toISOString().slice(0, 7);
  const [month, setMonth] = useState(currentMonth);
  
  const [postsCount, setPostsCount] = useState(0);
  const [reelsCount, setReelsCount] = useState(0);
  const [storiesCount, setStoriesCount] = useState(0);
  
  const [initialStatus, setInitialStatus] = useState<TaskStatus>('ideias');
  
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    if (clientId) {
      const c = clients.find((client) => client.id === clientId);
      if (c) {
        setClientName(c.name);
        setPostsCount(c.postsPerMonth || 0);
        setReelsCount(c.reelsPerMonth || 0);
        setStoriesCount(c.storiesPerMonth || 0);
      }
    } else {
      setClientName('');
      setPostsCount(0);
      setReelsCount(0);
      setStoriesCount(0);
    }
  }, [clientId, clients]);

  const handleGenerate = async () => {
    if (!clientId) {
      toast.error('Selecione um cliente.');
      return;
    }
    if (postsCount === 0 && reelsCount === 0 && storiesCount === 0) {
      toast.error('Nenhuma tarefa para gerar.');
      return;
    }

    setGenerating(true);
    
    // Set due date to the last day of the selected month
    const [y, m] = month.split('-');
    const lastDayOfMonth = new Date(parseInt(y), parseInt(m), 0).toISOString().slice(0, 10);

    const generateType = async (type: 'arte_estatica' | 'reels' | 'story', prefix: string, count: number) => {
      for (let i = 1; i <= count; i++) {
        const title = `${prefix} ${String(i).padStart(2, '0')}/${String(count).padStart(2, '0')} - ${clientName}`;
        await createTask({
          title,
          type,
          status: initialStatus,
          priority: 'normal',
          dueDate: lastDayOfMonth,
          clientId,
          clientName,
          description: `Demanda gerada automaticamente para o mês de ${month}.`,
        }, currentUser.memberId, currentUser.memberName);
      }
    };

    try {
      if (postsCount > 0) await generateType('arte_estatica', 'Post', postsCount);
      if (reelsCount > 0) await generateType('reels', 'Reels', reelsCount);
      if (storiesCount > 0) await generateType('story', 'Story', storiesCount);
      
      toast.success('Demandas geradas com sucesso!');
      onClose();
    } catch (error) {
      console.error(error);
      toast.error('Erro ao gerar demandas.');
    }
    
    setGenerating(false);
  };

  const clientOptions = clients.map((c) => ({ value: c.id, label: c.name }));

  return (
    <Modal open={open} onClose={onClose} title="Gerador Automático de Demandas" size="md">
      <div className="space-y-4">
        <p className="text-sm text-gray-500 dark:text-gray-400">
          Selecione um cliente para puxar as quantidades do contrato e gerar todas as demandas do mês de uma vez.
        </p>
        
        <Select
          label="Cliente"
          options={clientOptions}
          value={clientId}
          onChange={(e) => setClientId(e.target.value)}
          placeholder="Selecione um cliente..."
        />
        
        <Input
          label="Mês de Referência"
          type="month"
          value={month}
          onChange={(e) => setMonth(e.target.value)}
        />
        
        <div className="grid grid-cols-3 gap-4 pt-2">
          <Input
            label="Posts"
            type="number"
            min="0"
            value={postsCount.toString()}
            onChange={(e) => setPostsCount(parseInt(e.target.value) || 0)}
          />
          <Input
            label="Reels"
            type="number"
            min="0"
            value={reelsCount.toString()}
            onChange={(e) => setReelsCount(parseInt(e.target.value) || 0)}
          />
          <Input
            label="Stories"
            type="number"
            min="0"
            value={storiesCount.toString()}
            onChange={(e) => setStoriesCount(parseInt(e.target.value) || 0)}
          />
        </div>
        
        <Select
          label="Coluna Inicial (Status)"
          options={[
            { value: 'ideias', label: 'Ideias' },
            { value: 'a_fazer', label: 'A Fazer' },
          ]}
          value={initialStatus}
          onChange={(e) => setInitialStatus(e.target.value as TaskStatus)}
        />
        
        <div className="pt-2 text-xs text-orange-600 dark:text-orange-400 bg-orange-50 dark:bg-orange-900/20 p-2 rounded-lg">
          As tarefas serão criadas com data de vencimento para o último dia do mês selecionado. Você poderá movê-las e ajustar as datas livremente no quadro (Kanban).
        </div>
      </div>
      
      <div className="flex gap-3 justify-end pt-6">
        <Button variant="outline" onClick={onClose} disabled={generating}>
          Cancelar
        </Button>
        <Button onClick={handleGenerate} loading={generating}>
          Gerar {postsCount + reelsCount + storiesCount} Demandas
        </Button>
      </div>
    </Modal>
  );
}
