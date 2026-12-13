import { useState } from 'react';
import { db, type Visita, type Tecnico } from '../../db/db';
import { toast, customAlert } from '../../lib/notifications';
import { triggerFullSyncIfReachable } from '../../lib/sync';
import { ensureLoggedOfficer } from '../../lib/inspectionTeam';
import { normalizeTecnicos } from '../../lib/inspectionModel';

export function useRectificacaoVisita(visita: Visita | undefined) {
  const [showEditModal, setShowEditModal] = useState(false);
  const [editNotes, setEditNotes] = useState('');
  const [editStatus, setEditStatus] = useState('');
  const [editAtividade, setEditAtividade] = useState('');
  const [editTechnicians, setEditTechnicians] = useState<Tecnico[]>([]);
  const canEdit = () => {
    if (!visita) return false;
    if (!visita.synced) return true;
    if (visita.createdAt) {
      return (Date.now() - visita.createdAt) < 60 * 60 * 1000;
    }
    return false;
  };

  const getRemainingEditMinutes = () => {
    if (!visita) return 0;
    if (!visita.synced) return 60;
    if (!visita.createdAt) return 0;
    return Math.max(0, Math.ceil(((60 * 60 * 1000) - (Date.now() - visita.createdAt)) / 60000));
  };

  const handleOpenEdit = () => {
    if (!visita) return;
    if (!canEdit()) {
      customAlert.warning('Operação Bloqueada', 'Esta fiscalização foi submetida para o servidor e encontra-se registada há mais de 1 hora. Por razões de auditoria legal e conformidade legal, a retificação de dados está permanentemente bloqueada.');
      return;
    }
    setEditNotes(visita.notes || '');
    setEditStatus(visita.status);
    setEditAtividade(visita.atividadeEconomica || '');
    setEditTechnicians(normalizeTecnicos(visita.technicians));
    setShowEditModal(true);
  };

  const handleSaveEdit = async () => {
    if (!visita || !canEdit()) return;
    if (!editTechnicians.length) {
      toast.error('É necessário manter pelo menos um agente na fiscalização.');
      return;
    }
    try {
      const updatedVisita = {
        ...visita,
        notes: editNotes,
        status: editStatus as Visita['status'],
        atividadeEconomica: editAtividade,
        technicians: ensureLoggedOfficer(editTechnicians, visita.collectedBy ?? null),
        synced: false,
      };
      await db.visitas.put(updatedVisita);
      await db.syncQueue.add({
        entity: 'visita',
        action: 'update',
        entityId: visita.id!,
        payload: updatedVisita,
        timestamp: Date.now()
      });
      setShowEditModal(false);
      toast.success('Alterações guardadas com sucesso! O registo foi assinalado para ressincronização.');
      triggerFullSyncIfReachable().catch((err) => {
        console.warn('[drcae] Sync imediato após retificação falhou; registo ficará pendente.', err);
      });
    } catch (e) {
      console.error(e);
      toast.error('Erro ao atualizar a fiscalização.');
    }
  };

  return {
    showEditModal, setShowEditModal,
    editNotes, setEditNotes, editStatus, setEditStatus,
    editAtividade, setEditAtividade, editTechnicians, setEditTechnicians,
    canEdit, getRemainingEditMinutes, handleOpenEdit, handleSaveEdit,
  };
}
