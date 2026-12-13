import { db } from '../../db/db';
import { addAppLog } from '../appLogs';
import { toast } from '../notifications';

export async function reportInspectionTeamReviews(value: unknown): Promise<void> {
  if (!Array.isArray(value)) return;
  const ids = [...new Set(value.filter((id): id is string => typeof id === 'string'))].sort();
  const snapshot = JSON.stringify(ids);
  const previous = await db.metadata.get('inspection_team_reviews');
  if (previous?.value === snapshot) return;
  await db.metadata.put({ key: 'inspection_team_reviews', value: snapshot });
  if (!ids.length) return;
  const message = `${ids.length} fiscalização(ões) com equipa histórica sem identificadores. A equipa precisa de revisão administrativa.`;
  addAppLog('warn', 'sync', message, { inspectionIds: ids });
  toast.info(message);
}
