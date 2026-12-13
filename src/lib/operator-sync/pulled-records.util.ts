import type { Visita } from '../../db/db';
import { normalizeRepresentante } from '../inspectionModel';

export function preservePending<T extends {synced?: boolean}>(remote: T, local: T | undefined): T {
  return local && local.synced !== true ? local : remote;
}

export function preserveCollectedParticipants(remote: Visita, local: Visita | undefined) {
  const incoming = normalizeRepresentante(remote.representante);
  const existing = normalizeRepresentante(local?.representante);
  return {
    representante: incoming.name || incoming.docNumber || incoming.docType ? incoming : existing,
    collectedBy: remote.collectedBy ?? local?.collectedBy ?? null,
  };
}
