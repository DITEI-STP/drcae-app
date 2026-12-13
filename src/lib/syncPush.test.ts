import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { db } from '../db/db';
import { setActiveKey } from './crypto';
import { syncPush } from './syncPush';
import { pushSync } from './api';

vi.mock('./api', () => ({ pushSync: vi.fn(), AuthSyncError: class extends Error {} }));
beforeEach(async () => { await db.open(); localStorage.clear(); });
afterEach(async () => { db.close(); await db.delete(); setActiveKey(null); vi.clearAllMocks(); });

describe('dependências do push', () => {
  it('o envio por outra sessão conserva o responsável guardado na recolha', async () => {
    setActiveKey({ type: 'fallback', hash: new Uint8Array(32).fill(1) });
    const author = { uid: 'collector', name: 'Ana Costa' };
    localStorage.setItem('drcae_officer_info', JSON.stringify({ uid: 'sender', name: 'Bento Silva' }));
    await db.visitas.put({ id: 'visit-author', firmaId: 'firm', date: '2026-10-28', time: '10:00',
      technicians: [author], collectedBy: author, representante: 'Maria', status: 'Regularizado', synced: false });
    vi.mocked(pushSync).mockResolvedValue({ accepted: ['visit-author'], errors: [] });
    await syncPush();
    expect(pushSync).toHaveBeenCalledWith(expect.objectContaining({ visitas: [expect.objectContaining({ collectedBy: author, technicians: [author] })] }));
    expect((await db.visitas.get('visit-author'))?.collectedBy).toEqual(author);
    localStorage.removeItem('drcae_officer_info');
  });
  it('reenvia firma já marcada como sincronizada com a fiscalização que ficou pendente', async () => {
    setActiveKey({ type: 'fallback', hash: new Uint8Array(32).fill(1) });
    await db.firmas.put({ id: 'firma-local', name: 'MARINA', nif: '517842494', district: '', address: '', contact: '', email: '', type: '', representant: '', synced: true,
      atividades: [{ id: 'actividade-local', atividade: 'Supermercado', local: 'Bobo Forro', ramo: '' }] });
    await db.visitas.put({ id: 'visita-local', firmaId: 'firma-local', date: '2026-10-21', time: '16:22', technicians: [], representante: { name: 'Representante', docType: 'bi', docNumber: '1' }, status: 'Regularizado', synced: false });
    vi.mocked(pushSync).mockResolvedValue({ accepted: ['firma-local', 'visita-local'], errors: [] });
    const result = await syncPush();
    expect(pushSync).toHaveBeenCalledWith(expect.objectContaining({
      firmas: [expect.objectContaining({ id: 'firma-local', atividades: [expect.objectContaining({ id: 'actividade-local' })] })],
      visitas: [expect.objectContaining({ id: 'visita-local' })],
    }));
    expect(result.errors).toEqual([]);
    expect((await db.visitas.get('visita-local'))?.synced).toBe(true);
  });
});
