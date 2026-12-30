import { useContext } from 'react';
import {
  HouseholdContext,
  type HouseholdContextValue,
} from '@/context/household-context';

export function useHousehold(): HouseholdContextValue {
  const context = useContext(HouseholdContext);
  if (!context) {
    throw new Error('useHousehold must be used within a HouseholdProvider');
  }
  return context;
}
