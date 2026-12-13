import type { Agente, Visita } from '../../db/db';
import { normalizeRepresentante } from '../../lib/inspectionModel';
import { ensureLoggedOfficer } from '../../lib/inspectionTeam';

export function visitParticipants(visita: Visita, catalog: Agente[] = []) {
  const byUid = new Map(catalog.map(agent => [agent.uid, agent]));
  return {
    representative: normalizeRepresentante(visita.representante),
    team: ensureLoggedOfficer(visita.technicians, visita.collectedBy ?? null).map(member => ({
      ...member,
      name: byUid.get(member.uid)?.name || member.name,
      category: byUid.get(member.uid)?.category || 'Categoria por indicar',
      participation: member.uid && member.uid === visita.collectedBy?.uid ? 'Responsável pelo registo' : 'Membro',
    })),
  };
}
