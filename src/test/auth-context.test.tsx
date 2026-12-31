import { act, renderHook, waitFor } from '@testing-library/react';
import { useContext, type ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthContext, AuthProvider } from '@/context/auth-context';
import {
  OfflineSyncContext,
  type OfflineSyncContextValue,
} from '@/context/offline-sync-context';

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  onAuthStateChange: vi.fn(),
  signInWithOAuth: vi.fn(),
  signOut: vi.fn(),
  from: vi.fn(),
}));

vi.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: mocks.getSession,
      onAuthStateChange: mocks.onAuthStateChange,
      signInWithOAuth: mocks.signInWithOAuth,
      signOut: mocks.signOut,
    },
    from: mocks.from,
  },
}));

type AuthCallback = (event: string, session: null) => void | Promise<void>;

const clearQueue = vi.fn();
const offlineSync: OfflineSyncContextValue = {
  isOnline: true,
  pendingCount: 1,
  hasStalePending: false,
  isSyncing: false,
  failedSync: false,
  syncNow: vi.fn(),
  enqueue: vi.fn(),
  clearQueue,
};
let emitAuthEvent: AuthCallback = () => undefined;

async function renderAuth() {
  const view = renderHook(() => useContext(AuthContext), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <OfflineSyncContext.Provider value={offlineSync}>
        <AuthProvider>{children}</AuthProvider>
      </OfflineSyncContext.Provider>
    ),
  });
  await waitFor(() => expect(view.result.current?.isLoading).toBe(false));
  const signOut = async () => {
    let result: { error: Error | null } | undefined;
    await act(async () => {
      result = await view.result.current?.signOut();
    });
    return result;
  };
  return { view, signOut };
}

beforeEach(() => {
  mocks.getSession.mockReset().mockResolvedValue({
    data: { session: null },
    error: null,
  });
  mocks.onAuthStateChange
    .mockReset()
    .mockImplementation((callback: AuthCallback) => {
      emitAuthEvent = callback;
      return { data: { subscription: { unsubscribe: vi.fn() } } };
    });
  mocks.signOut.mockReset();
  mocks.signInWithOAuth.mockReset();
  mocks.from.mockReset();
  clearQueue.mockReset().mockResolvedValue(undefined);
});

describe('AuthProvider OAuth', () => {
  it('uses an explicit Google callback marker', async () => {
    mocks.signInWithOAuth.mockResolvedValue({ error: null });
    const { view } = await renderAuth();

    let result: { error: Error | null } | undefined;
    await act(async () => {
      result = await view.result.current?.signInWithGoogle();
    });

    expect(mocks.signInWithOAuth).toHaveBeenCalledWith(
      expect.objectContaining({
        provider: 'google',
        options: expect.objectContaining({
          redirectTo: expect.stringContaining(
            '?oauth_callback=google',
          ),
        }),
      }),
    );
    expect(result).toEqual({ error: null });
  });
});

describe('AuthProvider sign-out', () => {
  it('clears the queue after a successful sign-out', async () => {
    mocks.signOut.mockResolvedValue({ error: null });
    const { signOut } = await renderAuth();

    const result = await signOut();

    expect(mocks.signOut).toHaveBeenCalledTimes(1);
    expect(mocks.signOut).toHaveBeenCalledWith({ scope: 'local' });
    expect(clearQueue).toHaveBeenCalledTimes(1);
    expect(result).toEqual({ error: null });
  });

  it('keeps the queue when Supabase reports a sign-out error', async () => {
    const failure = new Error('Failed to fetch');
    mocks.signOut.mockResolvedValue({ error: failure });
    const { signOut } = await renderAuth();

    const result = await signOut();

    expect(mocks.signOut).toHaveBeenCalledWith({ scope: 'local' });
    expect(clearQueue).not.toHaveBeenCalled();
    expect(result?.error).toBe(failure);
  });

  it('keeps the queue when sign-out throws', async () => {
    mocks.signOut.mockRejectedValue(new Error('Failed to fetch'));
    const { signOut } = await renderAuth();

    const result = await signOut();

    expect(clearQueue).not.toHaveBeenCalled();
    expect(result?.error).toBeInstanceOf(Error);
  });

  it('does not clear the queue on a SIGNED_OUT event it did not start', async () => {
    const { view } = await renderAuth();

    await act(async () => {
      await emitAuthEvent('SIGNED_OUT', null);
    });

    expect(view.result.current?.isAuthenticated).toBe(false);
    expect(mocks.signOut).not.toHaveBeenCalled();
    expect(clearQueue).not.toHaveBeenCalled();
  });
});
