import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { useCollectionTeam } from './useCollectionTeam';
import { parseDraft, serializeDraft, type DraftPayload } from '../../lib/visitaDraftState';

const author = { uid: 'collector', name: 'Ana' };
const sender = { uid: 'sender', name: 'Bento' };
let team: ReturnType<typeof useCollectionTeam>;
let host: HTMLDivElement;
let root: Root;
function Harness() { team = useCollectionTeam(); return null; }
beforeEach(async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  localStorage.clear();
  localStorage.setItem('drcae_officer_info', JSON.stringify(author));
  host = document.createElement('div'); root = createRoot(host);
  await act(async () => { root.render(createElement(Harness)); });
});
afterEach(async () => { await act(async () => root.unmount()); localStorage.clear(); });

it('inclui o utilizador da recolha e mantém-no no rascunho após trocar a sessão', async () => {
  expect(team.technicians).toEqual([author]);
  const saved = serializeDraft({ collectedBy: team.collectedBy, technicians: team.technicians } as DraftPayload);
  localStorage.setItem('drcae_officer_info', JSON.stringify(sender));
  await act(async () => { root.unmount(); root = createRoot(host); root.render(createElement(Harness)); });
  expect(team.collectedBy).toEqual(sender);
  await act(async () => { team.restoreCollectionTeam(parseDraft(saved)!); });
  await act(async () => { team.setTechnicians([]); });
  expect(team.collectedBy).toEqual(author);
  expect(team.technicians).toEqual([author]);
});

it('não atribui ao utilizador actual um rascunho antigo sem autoria', async () => {
  await act(async () => { team.restoreCollectionTeam({ draftVersion: 4, savedAt: 1, technicians: [sender] }); });
  expect(team.collectedBy).toBeNull();
  expect(team.technicians).toEqual([sender]);
});
