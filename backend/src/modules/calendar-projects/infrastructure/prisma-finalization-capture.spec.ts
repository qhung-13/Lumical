import { Prisma } from '../../../platform/database/infrastructure/generated/client';
import type { PrismaTransactions } from '../../../platform/database/infrastructure/prisma-transactions';
import type { ProjectRepository } from '../application/project-repository';
import { PrismaFinalizationCapture } from './prisma-finalization-capture';

const repository = new PrismaFinalizationCapture(
  {} as PrismaTransactions,
  {} as ProjectRepository,
);
const failure = (code: string, meta?: Record<string, unknown>) =>
  new Prisma.PrismaClientKnownRequestError('test database failure', {
    code,
    meta,
    clientVersion: 'test',
  });

it.each([
  [failure('P2034'), 'RETRY'],
  [failure('P2010', { code: '40001' }), 'RETRY'],
  [
    failure('P2039', {
      driverAdapterError: { cause: { originalCode: '40P01' } },
    }),
    'RETRY',
  ],
  [
    failure('P2002', {
      driverAdapterError: {
        cause: { constraint: { index: 'finalization_intents_pkey' } },
      },
    }),
    'RETRY',
  ],
  [failure('P2002', { target: 'finalization_intents_pkey' }), 'RETRY'],
  [
    failure('P2002', {
      modelName: 'FinalizationIntent',
      target: ['actor_id', 'operation', 'key_digest'],
    }),
    'RETRY',
  ],
  [failure('P2002', { target: 'finalization_intents_version_id_key' }), null],
  [
    failure('P2002', {
      target: 'shareable_calendar_versions_project_id_version_number_key',
    }),
    null,
  ],
  [failure('P2003'), null],
  [failure('P2010', { code: '23514' }), null],
  [failure('P1017'), 'UNAVAILABLE'],
  [failure('P2028'), 'UNAVAILABLE'],
  [
    failure('P2039', {
      driverAdapterError: { cause: { originalCode: '08007' } },
    }),
    'UNAVAILABLE',
  ],
  [new Error('failure with no classified database code'), null],
])(
  'classifies only the reviewed constraints and transaction errors',
  (error, expected) => {
    expect(repository.databaseFailure(error)).toBe(expected);
  },
);
