import { expect, it } from 'vitest';
import { visitParticipants } from './participants.util';

it('mostra representante completo e responsável para além dos membros escolhidos', () => {
  const collectedBy = { uid: 'collector', name: 'Ana Costa' };
  const colleague = { uid: 'colleague', name: 'Bento' };
  const result = visitParticipants({ firmaId: 'firm', date: '', time: '', status: 'Regularizado',
    representante: { name: 'Maria', docType: 'bi', docNumber: '123' }, collectedBy, technicians: [colleague, collectedBy],
  }, [{ ...collectedBy, category: 'Inspectora' }]);
  expect(result.representative).toMatchObject({ name: 'Maria', docType: 'bi', docNumber: '123' });
  expect(result.team.map(person => [person.name, person.category, person.participation])).toEqual([
    ['Ana Costa', 'Inspectora', 'Responsável pelo registo'], ['Bento', 'Categoria por indicar', 'Membro'],
  ]);
});
