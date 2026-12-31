import { describe, expect, it } from 'vitest';
import {
  deserializeMutation,
  incrementQueuedMutationRetry,
  isItemAlreadyCreatedError,
  isPermanentMutationError,
  MAX_SCHEMA_MISMATCH_ATTEMPTS,
  PermanentMutationError,
  serializeMutation,
  shouldDropMutation,
  sortMutationsFIFO,
  type QueuedMutation,
} from '@/lib/offline-queue';

function createMutation(
  id: string,
  createdAt: string,
  retryCount = 0,
): QueuedMutation {
  return {
    id,
    household_id: 'household-1',
    client_op_id: `operation-${id}`,
    type: 'stock_consume',
    payload: { p_item_id: 'item-1', p_quantity: 1 },
    created_at: createdAt,
    retry_count: retryCount,
  };
}

describe('offline mutation queue', () => {
  it('keeps queue data structures sortable in FIFO order', () => {
    const latest = createMutation('mutation-c', '2026-12-30T10:02:00.000Z');
    const earliest = createMutation('mutation-a', '2026-12-30T10:00:00.000Z');
    const middle = createMutation('mutation-b', '2026-12-30T10:01:00.000Z');

    expect(sortMutationsFIFO([latest, middle, earliest])).toEqual([
      earliest,
      middle,
      latest,
    ]);
  });

  it('increments the retry count without mutating the original', () => {
    const mutation = createMutation(
      'mutation-a',
      '2026-12-30T10:00:00.000Z',
      2,
    );

    const incremented = incrementQueuedMutationRetry(mutation);

    expect(incremented.retry_count).toBe(3);
    expect(mutation.retry_count).toBe(2);
  });

  it('serializes and deserializes mutation payloads', () => {
    const mutation = createMutation('mutation-a', '2026-12-30T10:00:00.000Z');
    mutation.payload = {
      p_item_id: 'item-1',
      p_quantity: 3,
      p_reason: 'Used in meal',
    };

    const restored = deserializeMutation(serializeMutation(mutation));

    expect(restored).toEqual(mutation);
  });
});

describe('permanent mutation error classification', () => {
  it('treats final server rejections as permanent', () => {
    const permanentErrors: [string, unknown][] = [
      ['grant or RLS denial', { code: '42501' }],
      ['unique violation', { code: '23505' }],
      ['not found raised by a stock function', { code: 'P0002' }],
      ['invalid parameter value', { code: '22023' }],
      [
        'version conflict',
        new PermanentMutationError('Someone just edited this item'),
      ],
    ];

    for (const [label, error] of permanentErrors) {
      expect(isPermanentMutationError(error), label).toBe(true);
    }
  });

  it('keeps network, auth, and unknown failures retryable', () => {
    const retryableErrors: [string, unknown][] = [
      ['Chrome fetch failure', new TypeError('Failed to fetch')],
      ['Safari fetch failure', { message: 'TypeError: Load failed', code: '' }],
      ['expired JWT', { code: 'PGRST301' }],
      ['serialization failure', { code: '40001' }],
      ['undefined table', { code: '42P01' }],
      ['null', null],
      ['string', 'permission denied'],
    ];

    for (const [label, error] of retryableErrors) {
      expect(isPermanentMutationError(error), label).toBe(false);
    }
  });
});

describe('queued mutation drop decision', () => {
  const lastAttempt = MAX_SCHEMA_MISMATCH_ATTEMPTS - 1;

  it('drops a final server rejection on the first attempt', () => {
    const conflict = new PermanentMutationError('conflict');

    expect(shouldDropMutation({ code: '42501' }, 0)).toBe(true);
    expect(shouldDropMutation(conflict, 0)).toBe(true);
  });

  it('drops a schema mismatch only once the attempts run out', () => {
    const mismatchErrors: [string, unknown][] = [
      ['function missing from the schema cache', { code: 'PGRST202' }],
      ['column missing from the schema cache', { code: 'PGRST204' }],
      ['request PostgREST cannot parse', { code: 'PGRST100' }],
      ['undefined function', { code: '42883' }],
      ['undefined table', { code: '42P01' }],
    ];

    for (const [label, error] of mismatchErrors) {
      expect(shouldDropMutation(error, lastAttempt - 1), label).toBe(false);
      expect(shouldDropMutation(error, lastAttempt), label).toBe(true);
    }
  });

  it('never drops network, auth, or server-side failures', () => {
    const retryableErrors: [string, unknown][] = [
      ['Chrome fetch failure', new TypeError('Failed to fetch')],
      ['Safari fetch failure', { message: 'TypeError: Load failed', code: '' }],
      ['expired JWT', { code: 'PGRST301' }],
      ['database unreachable', { code: 'PGRST000' }],
      ['serialization failure', { code: '40001' }],
      ['statement timeout', { code: '57014' }],
      ['gateway error without a code', { message: 'Bad Gateway' }],
      ['null', null],
    ];

    for (const [label, error] of retryableErrors) {
      expect(shouldDropMutation(error, 1000), label).toBe(false);
    }
  });
});

describe('repeated item insert detection', () => {
  it('recognizes a duplicate on the item key as already applied', () => {
    const appliedErrors = [
      {
        code: '23505',
        message: 'duplicate key value violates unique constraint "items_pkey"',
      },
      {
        code: '23505',
        message:
          'duplicate key value violates unique constraint "items_household_id_key"',
      },
    ];

    for (const error of appliedErrors) {
      expect(isItemAlreadyCreatedError(error)).toBe(true);
    }
  });

  it('leaves every other rejection as a rejection', () => {
    const rejections: [string, unknown][] = [
      [
        'active barcode conflict',
        {
          code: '23505',
          message:
            'duplicate key value violates unique constraint "items_hh_barcode_active_key"',
        },
      ],
      [
        'another table with a similar key name',
        {
          code: '23505',
          message:
            'duplicate key value violates unique constraint "shopping_list_items_pkey"',
        },
      ],
      [
        'different SQLSTATE',
        { code: '23503', message: 'violates "items_pkey"' },
      ],
      ['duplicate without a message', { code: '23505' }],
      ['plain error', new Error('"items_pkey"')],
      ['null', null],
    ];

    for (const [label, error] of rejections) {
      expect(isItemAlreadyCreatedError(error), label).toBe(false);
    }
  });
});
