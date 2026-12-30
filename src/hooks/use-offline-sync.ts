import { useContext } from 'react';
import {
  OfflineSyncContext,
  type OfflineSyncContextValue,
} from '@/context/offline-sync-context';

export function useOfflineSync(): OfflineSyncContextValue {
  const context = useContext(OfflineSyncContext);
  if (!context) {
    throw new Error('useOfflineSync must be used within OfflineSyncProvider');
  }
  return context;
}
