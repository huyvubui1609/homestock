import { describe, expect, it } from 'vitest';
import {
  deserializeMutation,
  incrementQueuedMutationRetry,
  serializeMutation,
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
    const latest = createMutation(
      'mutation-c',
      '2026-12-30T10:02:00.000Z',
    );
    const earliest = createMutation(
      'mutation-a',
      '2026-12-30T10:00:00.000Z',
    );
    const middle = createMutation(
      'mutation-b',
      '2026-12-30T10:01:00.000Z',
    );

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
    const mutation = createMutation(
      'mutation-a',
      '2026-12-30T10:00:00.000Z',
    );
    mutation.payload = {
      p_item_id: 'item-1',
      p_quantity: 3,
      p_reason: 'Used in meal',
    };

    const restored = deserializeMutation(serializeMutation(mutation));

    expect(restored).toEqual(mutation);
  });
});
