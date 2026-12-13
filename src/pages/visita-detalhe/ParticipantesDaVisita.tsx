import { useLiveQuery } from 'dexie-react-hooks';
import { db, type Visita } from '../../db/db';
import Avatar from '../../components/Avatar';
import { readAssetGroup } from '../../lib/assetGroup';
import { visitParticipants } from './participants.util';

export default function ParticipantesDaVisita({ visita }: { visita: Visita }) {
  const catalog = useLiveQuery(() => db.agentes.toArray(), []) ?? [];
  const { representative, team } = visitParticipants(visita, catalog);
  const document = representative.docTypeName || readAssetGroup('tdocument').find(item => item.code === representative.docType)?.name || representative.docType;
  return <section className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-5">
    <div>
      <h3 className="text-xs font-bold uppercase text-slate-500 dark:text-slate-400 mb-2">Representante no local</h3>
      <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{representative.name || 'Não registado'}</p>
      <dl className="grid grid-cols-2 gap-3 mt-3 text-sm break-words">
        <div><dt className="text-xs text-slate-500">Tipo de documento</dt><dd className="text-slate-800 dark:text-slate-200">{document || 'Não registado'}</dd></div>
        <div><dt className="text-xs text-slate-500">Número de documento</dt><dd className="text-slate-800 dark:text-slate-200">{representative.docNumber || 'Não registado'}</dd></div>
      </dl>
    </div>
    <div>
      <h3 className="text-xs font-bold uppercase text-slate-500 dark:text-slate-400 mb-3">Equipa técnica</h3>
      <ul className="space-y-3">{team.map((member, index) => <li key={member.uid || index} className="flex gap-3 items-center">
        <Avatar ownerUid={member.uid} nome={member.name} className="h-10 w-10 shrink-0 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-xs font-bold" />
        <div className="min-w-0 break-words"><p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{member.name}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">{member.category} · {member.participation}</p></div>
      </li>)}</ul>
      {!team.length && <p className="text-sm text-slate-500">Equipa não registada.</p>}
      {!visita.collectedBy && <p className="text-xs text-amber-700 dark:text-amber-400 mt-3">Responsável pelo registo por confirmar nos dados históricos.</p>}
    </div>
    {visita.syncAt && <p className="text-xs text-slate-500 dark:text-slate-400">Sincronizado em {new Date(visita.syncAt).toLocaleString('pt-PT')}</p>}
  </section>;
}
