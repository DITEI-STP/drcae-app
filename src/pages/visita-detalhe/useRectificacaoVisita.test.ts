import 'fake-indexeddb/auto';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { db, type Visita } from '../../db/db';
import { setActiveKey } from '../../lib/crypto';
import { pushSync } from '../../lib/api';
import { syncPush } from '../../lib/syncPush';
import { useRectificacaoVisita } from './useRectificacaoVisita';
import { toast } from '../../lib/notifications';
import EquipaDaRectificacao from './EquipaDaRectificacao';

vi.mock('../../lib/sync', () => ({ triggerFullSyncIfReachable: vi.fn().mockResolvedValue(undefined) }));
vi.mock('../../lib/api', () => ({ pushSync: vi.fn(), AuthSyncError: class extends Error {} }));
vi.mock('../../lib/notifications', () => ({ toast: { success: vi.fn(), error: vi.fn() }, customAlert: { warning: vi.fn() } }));

const team = [
  { uid: '019f8aa2-379d-7671-9f45-35bae979b751', name: 'Marcelo' },
  { uid: '019f8aa2-379d-7671-9f45-35bae979b752', name: 'Ceciliano' },
];
const visit: Visita = {
  id: 'visit-a', firmaId: 'firm-a', date: '2026-10-21', time: '10:42',
  technicians: team, representante: 'Representante', status: 'Regularizado',
  synced: true, createdAt: Date.now(), notes: 'Original',
};
let root: Root;
let host: HTMLDivElement;
let editor: ReturnType<typeof useRectificacaoVisita>;
function Harness({ value = visit }: { value?: Visita }) {
  editor = useRectificacaoVisita(value);
  return createElement(EquipaDaRectificacao, { members: editor.editTechnicians, onChange: editor.setEditTechnicians });
}

beforeEach(async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  localStorage.clear();
  await db.open();
  setActiveKey({ type: 'fallback', hash: new Uint8Array(32).fill(1) });
  await db.visitas.put(visit);
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
  await act(async () => { root.render(createElement(Harness)); });
});
afterEach(async () => {
  await act(async () => { root.unmount(); });
  host.remove();
  db.close(); await db.delete(); setActiveKey(null); vi.clearAllMocks();
});

it('rectificar só as notas conserva os UUID da equipa no registo, na fila e no push', async () => {
  await act(async () => { editor.handleOpenEdit(); });
  await act(async () => { editor.setEditNotes('Rectificação'); });
  await act(async () => { await editor.handleSaveEdit(); });
  expect((await db.visitas.get(visit.id))?.technicians).toEqual(team);
  expect((await db.syncQueue.toArray())[0].payload.technicians).toEqual(team);
  vi.mocked(pushSync).mockResolvedValue({ accepted: ['visit-a'], errors: [] });
  await syncPush();
  expect(pushSync).toHaveBeenCalledWith(expect.objectContaining({
    visitas: [expect.objectContaining({ notes: 'Rectificação', technicians: team })],
  }));
});

it('mantém a equipa histórica ao editar notas sem atribuir o agente que apenas rectifica', async () => {
  const legacyVisit = { ...visit, technicians: ['Marcelo', 'Ceciliano'] };
  await act(async () => { root.render(createElement(Harness, { value: legacyVisit })); });
  await act(async () => { editor.handleOpenEdit(); });
  await act(async () => { editor.setEditNotes('Nota histórica'); });
  await act(async () => { await editor.handleSaveEdit(); });
  expect((await db.visitas.get(visit.id))?.technicians).toEqual([
    { uid: '', name: 'Marcelo' }, { uid: '', name: 'Ceciliano' },
  ]);
});

it('não permite guardar uma equipa vazia', async () => {
  await act(async () => { editor.handleOpenEdit(); });
  await act(async () => { editor.setEditTechnicians([]); });
  await act(async () => { await editor.handleSaveEdit(); });
  expect((await db.visitas.get(visit.id))?.technicians).toEqual(team);
  expect(await db.syncQueue.count()).toBe(0);
  expect(toast.error).toHaveBeenCalled();
});

it('não grava uma rectificação quando o prazo já expirou', async () => {
  const expired = { ...visit, createdAt: Date.now() - 2 * 60 * 60 * 1000 };
  await act(async () => { root.render(createElement(Harness, { value: expired })); });
  await act(async () => { editor.setEditNotes('Fora do prazo'); });
  await act(async () => { await editor.handleSaveEdit(); });
  expect(await db.syncQueue.count()).toBe(0);
  expect((await db.visitas.get(visit.id))?.notes).toBe('Original');
});

it('seleccionar um agente do catálogo grava o UUID sem acrescentar quem apenas rectifica', async () => {
  const colleague = { uid: '019f8aa2-379d-7671-9f45-35bae979b754', name: 'Outro técnico' };
  localStorage.setItem('drcae_officer_info', JSON.stringify({ uid: 'different-user', name: 'Remetente' }));
  await act(async () => { await db.agentes.put(colleague); editor.handleOpenEdit(); });
  const add = Array.from(host.querySelectorAll('button')).find(button => button.textContent?.includes('Adicionar agente'))!;
  await act(async () => { add.click(); });
  await vi.waitFor(() => {
    expect(Array.from(host.querySelectorAll('button')).some(button => button.textContent?.includes('Outro técnico'))).toBe(true);
  });
  const select = Array.from(host.querySelectorAll('button')).find(button => button.textContent?.includes('Outro técnico'))!;
  await act(async () => { select.click(); });
  await act(async () => { await editor.handleSaveEdit(); });
  expect((await db.visitas.get(visit.id))?.technicians).toEqual([...team, colleague]);
});
