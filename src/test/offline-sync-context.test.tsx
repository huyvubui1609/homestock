import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { useContext, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  OfflineSyncContext,
  OfflineSyncProvider,
} from '@/context/offline-sync-context';
import {
  MAX_SCHEMA_MISMATCH_ATTEMPTS,
  type QueuedMutation,
} from '@/lib/offline-queue';

interface QueryResult {
  data: unknown;
  error: unknown;
}

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  onAuthStateChange: vi.fn(),
  rpc: vi.fn(),
  from: vi.fn(),
  queue: [] as QueuedMutation[],
  clearError: null as Error | null,
}));

vi.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: mocks.getSession,
      onAuthStateChange: mocks.onAuthStateChange,
    },
    rpc: mocks.rpc,
    from: mocks.from,
  },
}));

vi.mock('@/lib/offline-queue', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/offline-queue')>();
  return {
    ...actual,
    getPendingMutations: async () => [...mocks.queue],
    removeMutation: async (id: string) => {
      mocks.queue = mocks.queue.filter((mutation) => mutation.id !== id);
    },
    incrementRetryCount: async (id: string) => {
      mocks.queue = mocks.queue.map((mutation) =>
        mutation.id === id
          ? actual.incrementQueuedMutationRetry(mutation)
          : mutation,
      );
    },
    clearPendingMutations: async () => {
      if (mocks.clearError) throw mocks.clearError;
      mocks.queue = [];
    },
  };
});

const DUPLICATE_ITEM_KEY = {
  code: '23505',
  message: 'duplicate key value violates unique constraint "items_pkey"',
};
const DUPLICATE_BARCODE = {
  code: '23505',
  message:
    'duplicate key value violates unique constraint "items_hh_barcode_active_key"',
};

const notices: unknown[] = [];
const recordNotice = (event: Event) => {
  if (event instanceof CustomEvent) notices.push(event.detail);
};
let emitAuthEvent: (event: string) => void = () => undefined;

function createMutation(
  id: string,
  overrides: Partial<QueuedMutation> = {},
): QueuedMutation {
  return {
    id,
    household_id: 'household-1',
    client_op_id: `operation-${id}`,
    type: 'stock_consume',
    payload: { p_item_id: 'item-1', p_quantity: 1 },
    created_at: new Date().toISOString(),
    retry_count: 0,
    ...overrides,
  };
}

const ITEM_INSERT = {
  id: 'item-1',
  household_id: 'household-1',
  category_id: 'category-1',
  name: 'Milk',
  unit_label: 'bottle',
  created_by: 'user-1',
};

function createItemInsert(
  id: string,
  personIds: string[],
  legacyFields: Record<string, unknown> = {},
): QueuedMutation {
  return createMutation(id, {
    type: 'item_create',
    payload: {
      insert: { ...ITEM_INSERT, ...legacyFields },
      person_ids: personIds,
    },
  });
}

function createItemEdit(id: string, name: string): QueuedMutation {
  return createMutation(id, {
    type: 'item_update',
    payload: { item_id: 'item-1', version: 4, metadata: { name } },
  });
}

function createQueryBuilder(result: QueryResult) {
  const builder = {
    insert: vi.fn(),
    upsert: vi.fn(),
    update: vi.fn(),
    eq: vi.fn(),
    select: vi.fn(),
    single: vi.fn(),
    then: (onFulfilled: (value: QueryResult) => unknown) =>
      Promise.resolve(result).then(onFulfilled),
  };
  const chainMethods = [
    builder.insert,
    builder.upsert,
    builder.update,
    builder.eq,
    builder.select,
    builder.single,
  ];
  for (const method of chainMethods) {
    method.mockReturnValue(builder);
  }
  return builder;
}

async function renderProvider() {
  const queryClient = new QueryClient();
  const view = renderHook(() => useContext(OfflineSyncContext), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>
        <OfflineSyncProvider>{children}</OfflineSyncProvider>
      </QueryClientProvider>
    ),
  });
  await waitFor(() =>
    expect(view.result.current?.pendingCount).toBe(mocks.queue.length),
  );
  const syncNow = () =>
    act(async () => {
      await view.result.current?.syncNow();
    });
  return { queryClient, view, syncNow };
}

beforeEach(() => {
  mocks.queue = [];
  mocks.clearError = null;
  notices.length = 0;
  mocks.getSession.mockReset().mockResolvedValue({
    data: { session: { user: { id: 'user-1' } } },
    error: null,
  });
  mocks.rpc.mockReset().mockResolvedValue({ error: null });
  mocks.from.mockReset();
  mocks.onAuthStateChange
    .mockReset()
    .mockImplementation((callback: (event: string) => void) => {
      emitAuthEvent = callback;
      return { data: { subscription: { unsubscribe: vi.fn() } } };
    });
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  window.addEventListener('homestock:notice', recordNotice);
});

afterEach(() => {
  window.removeEventListener('homestock:notice', recordNotice);
  vi.restoreAllMocks();
});

describe('offline queue replay', () => {
  it('drops a rejected mutation, replays the rest, and shows the notice', async () => {
    mocks.queue = [createMutation('a'), createMutation('b')];
    mocks.rpc.mockResolvedValueOnce({
      error: { code: '42501', message: 'insufficient role' },
    });
    const { queryClient, view, syncNow } = await renderProvider();
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries');

    await syncNow();

    expect(mocks.rpc).toHaveBeenCalledTimes(2);
    expect(mocks.queue).toEqual([]);
    expect(notices).toEqual(['sync.changesDropped']);
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: ['household_snapshot'],
    });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['inventory'] });
    expect(view.result.current?.pendingCount).toBe(0);
    expect(view.result.current?.failedSync).toBe(false);
  });

  it('stops at a network failure and keeps every mutation', async () => {
    mocks.queue = [createMutation('a'), createMutation('b')];
    mocks.rpc.mockResolvedValueOnce({
      error: { code: '', message: 'TypeError: Failed to fetch' },
    });
    const { view, syncNow } = await renderProvider();

    await syncNow();

    expect(mocks.rpc).toHaveBeenCalledTimes(1);
    expect(
      mocks.queue.map((mutation) => [mutation.id, mutation.retry_count]),
    ).toEqual([
      ['a', 1],
      ['b', 0],
    ]);
    expect(notices).toEqual([]);
    expect(view.result.current?.pendingCount).toBe(2);
    expect(view.result.current?.failedSync).toBe(false);
  });

  it('leaves the queue untouched when there is no session', async () => {
    mocks.queue = [createMutation('a'), createMutation('b')];
    mocks.getSession.mockResolvedValue({
      data: { session: null },
      error: null,
    });
    const { view, syncNow } = await renderProvider();

    await syncNow();

    expect(mocks.rpc).not.toHaveBeenCalled();
    expect(
      mocks.queue.map((mutation) => [mutation.id, mutation.retry_count]),
    ).toEqual([
      ['a', 0],
      ['b', 0],
    ]);
    expect(notices).toEqual([]);
    expect(view.result.current?.pendingCount).toBe(2);
  });

  it('drops a schema mismatch only after the attempts run out', async () => {
    const mismatch = {
      error: {
        code: 'PGRST202',
        message: 'Could not find the function in the schema cache',
      },
    };
    mocks.queue = [
      createMutation('a', { retry_count: MAX_SCHEMA_MISMATCH_ATTEMPTS - 2 }),
      createMutation('b'),
    ];
    mocks.rpc.mockResolvedValueOnce(mismatch).mockResolvedValueOnce(mismatch);
    const { view, syncNow } = await renderProvider();

    await syncNow();

    expect(mocks.rpc).toHaveBeenCalledTimes(1);
    expect(mocks.queue.map((mutation) => mutation.id)).toEqual(['a', 'b']);
    expect(notices).toEqual([]);
    expect(view.result.current?.failedSync).toBe(true);

    await syncNow();

    expect(mocks.rpc).toHaveBeenCalledTimes(3);
    expect(mocks.queue).toEqual([]);
    expect(notices).toEqual(['sync.changesDropped']);
    expect(view.result.current?.failedSync).toBe(false);
  });

  it('treats a repeated item insert as applied and links its persons', async () => {
    const items = createQueryBuilder({ data: null, error: DUPLICATE_ITEM_KEY });
    const itemPersons = createQueryBuilder({ data: null, error: null });
    mocks.from.mockReturnValueOnce(items).mockReturnValueOnce(itemPersons);
    mocks.queue = [createItemInsert('a', ['person-1'])];
    const { syncNow } = await renderProvider();

    await syncNow();

    expect(mocks.from.mock.calls).toEqual([['items'], ['item_persons']]);
    expect(items.insert).toHaveBeenCalledWith(ITEM_INSERT);
    expect(itemPersons.upsert).toHaveBeenCalledWith(
      [
        {
          item_id: 'item-1',
          person_id: 'person-1',
          household_id: 'household-1',
        },
      ],
      { onConflict: 'item_id,person_id', ignoreDuplicates: true },
    );
    expect(mocks.queue).toEqual([]);
    expect(notices).toEqual([]);
  });

  it('sends an item insert queued by an older build without the columns clients cannot insert', async () => {
    const items = createQueryBuilder({ data: null, error: null });
    const itemPersons = createQueryBuilder({ data: null, error: null });
    mocks.from.mockReturnValueOnce(items).mockReturnValueOnce(itemPersons);
    mocks.queue = [
      createItemInsert('a', ['person-1'], {
        quantity: 0,
        created_at: '2026-12-30T08:00:00.000Z',
        updated_at: '2026-12-30T08:00:00.000Z',
      }),
    ];
    const { syncNow } = await renderProvider();

    await syncNow();

    expect(mocks.from.mock.calls).toEqual([['items'], ['item_persons']]);
    expect(items.insert).toHaveBeenCalledTimes(1);
    expect(items.insert).toHaveBeenCalledWith(ITEM_INSERT);
    expect(itemPersons.upsert).toHaveBeenCalledWith(
      [
        {
          item_id: 'item-1',
          person_id: 'person-1',
          household_id: 'household-1',
        },
      ],
      { onConflict: 'item_id,person_id', ignoreDuplicates: true },
    );
    expect(mocks.queue).toEqual([]);
    expect(notices).toEqual([]);
  });

  it('drops an item insert rejected for an active barcode', async () => {
    const items = createQueryBuilder({ data: null, error: DUPLICATE_BARCODE });
    mocks.from.mockReturnValueOnce(items);
    mocks.queue = [createItemInsert('a', ['person-1'])];
    const { syncNow } = await renderProvider();

    await syncNow();

    expect(mocks.from.mock.calls).toEqual([['items']]);
    expect(mocks.queue).toEqual([]);
    expect(notices).toEqual(['sync.changesDropped']);
  });

  it('sends a later edit with the version the earlier edit produced', async () => {
    const first = createQueryBuilder({ data: [{ version: 5 }], error: null });
    const second = createQueryBuilder({ data: [{ version: 6 }], error: null });
    mocks.from.mockReturnValueOnce(first).mockReturnValueOnce(second);
    mocks.queue = [
      createItemEdit('a', 'Milk'),
      createItemEdit('b', 'Fresh milk'),
    ];
    const { syncNow } = await renderProvider();

    await syncNow();

    expect(first.eq).toHaveBeenCalledWith('version', 4);
    expect(second.eq).toHaveBeenCalledWith('version', 5);
    expect(mocks.queue).toEqual([]);
    expect(notices).toEqual([]);
  });

  it('drops an edit whose version no longer matches the server', async () => {
    const items = createQueryBuilder({ data: [], error: null });
    mocks.from.mockReturnValueOnce(items);
    mocks.queue = [createItemEdit('a', 'Milk')];
    const { syncNow } = await renderProvider();

    await syncNow();

    expect(items.eq).toHaveBeenCalledWith('version', 4);
    expect(mocks.queue).toEqual([]);
    expect(notices).toEqual(['sync.changesDropped']);
  });
});

describe('sign-out cleanup', () => {
  it('clears the query cache and keeps the queue on SIGNED_OUT', async () => {
    const queryKey = ['inventory', 'household-1', 'items'];
    mocks.queue = [createMutation('a')];
    const { queryClient, view } = await renderProvider();
    queryClient.setQueryData(queryKey, []);

    act(() => emitAuthEvent('TOKEN_REFRESHED'));

    expect(mocks.queue).toHaveLength(1);
    expect(queryClient.getQueryData(queryKey)).toEqual([]);

    await act(async () => {
      emitAuthEvent('SIGNED_OUT');
    });

    await waitFor(() =>
      expect(queryClient.getQueryData(queryKey)).toBeUndefined(),
    );
    expect(mocks.queue.map((mutation) => mutation.id)).toEqual(['a']);
    expect(view.result.current?.pendingCount).toBe(1);
  });

  it('empties the queue and resets the count through clearQueue', async () => {
    mocks.queue = [createMutation('a'), createMutation('b')];
    const { view } = await renderProvider();

    await act(async () => {
      await view.result.current?.clearQueue();
    });

    expect(mocks.queue).toEqual([]);
    expect(view.result.current?.pendingCount).toBe(0);
  });

  it('keeps the queue and does not throw when clearing fails', async () => {
    const failure = new Error('IndexedDB is unavailable');
    mocks.queue = [createMutation('a'), createMutation('b')];
    mocks.clearError = failure;
    const { view } = await renderProvider();

    await act(async () => {
      await view.result.current?.clearQueue();
    });

    expect(console.error).toHaveBeenCalledWith(
      'Could not clear pending mutations',
      failure,
    );
    expect(mocks.queue).toHaveLength(2);
    expect(view.result.current?.pendingCount).toBe(2);
  });

  it('replays a queue that survived SIGNED_OUT after the next sign-in', async () => {
    mocks.queue = [createMutation('a')];
    const { view, syncNow } = await renderProvider();
    mocks.getSession.mockResolvedValue({
      data: { session: null },
      error: null,
    });
    await act(async () => {
      emitAuthEvent('SIGNED_OUT');
    });

    await syncNow();

    expect(mocks.rpc).not.toHaveBeenCalled();
    expect(mocks.queue.map((mutation) => mutation.id)).toEqual(['a']);

    mocks.getSession.mockResolvedValue({
      data: { session: { user: { id: 'user-1' } } },
      error: null,
    });
    await syncNow();

    expect(mocks.rpc).toHaveBeenCalledTimes(1);
    expect(mocks.queue).toEqual([]);
    expect(view.result.current?.pendingCount).toBe(0);
  });
});
