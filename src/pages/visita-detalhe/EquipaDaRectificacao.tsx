import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { Tecnico } from '../../db/db';
import PickerSheet from '../../components/PickerSheet';
import { readAgentesCatalog } from '../../lib/agentesCatalog';
import { loggedOfficerFromStorage } from '../../lib/inspectionTeam';

export default function EquipaDaRectificacao({ members, onChange }: {
  members: Tecnico[];
  onChange: (members: Tecnico[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const officers = useLiveQuery(readAgentesCatalog, []);
  const loggedOfficer = loggedOfficerFromStorage();
  const options = (officers ?? [])
    .filter(officer => !members.some(member => member.uid === officer.uid))
    .map(officer => ({ value: officer.uid, label: officer.name, hint: officer.number }));

  return (
    <div className="space-y-2">
      <p className="text-xs font-bold text-slate-600 dark:text-slate-300">Equipa de fiscalização</p>
      {members.map((member, index) => (
        <div key={member.uid || `legacy-${index}`} className="flex items-center justify-between gap-2 text-sm">
          <div>
            <span>{member.name}</span>
            {!member.uid && <p className="text-xs text-amber-600">Registo antigo — sem identificador</p>}
          </div>
          {member.uid && member.uid === loggedOfficer?.uid ? (
            <span className="text-xs text-slate-500">Agente autenticado</span>
          ) : (
            <button type="button" className="min-h-11 px-2 text-red-600"
              aria-label={`Remover ${member.name}`}
              onClick={() => onChange(members.filter((_, position) => position !== index))}>
              Remover
            </button>
          )}
        </div>
      ))}
      <button type="button" className="min-h-11 text-sm font-semibold text-indigo-600"
        onClick={() => setOpen(true)}>Adicionar agente do catálogo</button>
      <PickerSheet open={open} title="Adicionar agente" options={options} value={null}
        onClose={() => setOpen(false)} onSelect={uid => {
          const officer = officers?.find(item => item.uid === uid);
          if (officer) onChange([...members, { uid, name: officer.name, number: officer.number }]);
          setOpen(false);
        }} />
    </div>
  );
}
