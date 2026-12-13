import { useCallback, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import type { Tecnico } from '../../db/db';
import { ensureLoggedOfficer, loggedOfficerFromStorage } from '../../lib/inspectionTeam';
import { normalizeTecnicos } from '../../lib/inspectionModel';
import type { DraftState } from '../../lib/visitaDraftState';

export function useCollectionTeam() {
  const [collectedBy, setCollectedBy] = useState(loggedOfficerFromStorage);
  const collector = useRef(collectedBy);
  const [technicians, setTeam] = useState<Tecnico[]>(() => {
    try { return ensureLoggedOfficer(JSON.parse(localStorage.getItem('drcae_equipe') || '[]'), collector.current); }
    catch { return ensureLoggedOfficer([], collector.current); }
  });
  const setTechnicians: Dispatch<SetStateAction<Tecnico[]>> = useCallback(update => {
    setTeam(current => ensureLoggedOfficer(typeof update === 'function' ? update(current) : update, collector.current));
  }, []);
  const restoreCollectionTeam = (draft: DraftState) => {
    // Um rascunho antigo não prova quem iniciou a recolha. Não usar a sessão que o retoma.
    collector.current = draft.collectedBy ?? null;
    setCollectedBy(collector.current);
    if (Array.isArray(draft.technicians)) setTechnicians(normalizeTecnicos(draft.technicians));
  };
  return { collectedBy, technicians, setTechnicians, restoreCollectionTeam };
}
