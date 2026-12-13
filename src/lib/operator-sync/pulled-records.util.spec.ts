import { expect, it } from 'vitest';
import { preservePending, preserveCollectedParticipants } from './pulled-records.util';
import type { Visita } from '../../db/db';
it('keeps every unacknowledged local field and its unsent state', () => {
  const local = { notes: 'Offline proof', synced: false };
  expect(preservePending({ notes: 'Old server note', synced: true }, local)).toBe(local);
});

it('a actualização não apaga o representante nem a autoria local perante um servidor antigo', () => {
  const local: Visita = { firmaId: 'firm', date: '', time: '', status: 'Regularizado', technicians: [],
    representante: { name: 'Maria', docType: 'bi', docNumber: '123' }, collectedBy: { uid: 'author', name: 'Ana' }, synced: true };
  const result = preserveCollectedParticipants({ ...local, representante: '', collectedBy: null }, local);
  expect(result.representante).toMatchObject({ name: 'Maria', docType: 'bi', docNumber: '123' });
  expect(result.collectedBy).toEqual(local.collectedBy);
});
it('accepts the canonical migration only after acknowledgement', () => {
  const remote = { firmaId: 'canonical', synced: true };
  expect(preservePending(remote, { firmaId: 'old', synced: true })).toBe(remote);
  expect(preservePending(remote, undefined)).toBe(remote);
});
