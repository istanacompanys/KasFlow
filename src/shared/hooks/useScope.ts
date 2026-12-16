import { createContext, createElement, useContext, useState, type ReactNode } from 'react';
import type { ScopeFilter } from '@/core/types/common';

interface ScopeContextValue {
  scopeFilter: ScopeFilter;
  setScopeFilter: (scope: ScopeFilter) => void;
}

const ScopeContext = createContext<ScopeContextValue | null>(null);

export function ScopeProvider({ children }: { children: ReactNode }) {
  const [scopeFilter, setScopeFilter] = useState<ScopeFilter>('all');

  return createElement(
    ScopeContext.Provider,
    { value: { scopeFilter, setScopeFilter } },
    children
  );
}

export function useScope(): ScopeContextValue {
  const ctx = useContext(ScopeContext);
  if (!ctx) {
    throw new Error('useScope must be used within ScopeProvider');
  }
  return ctx;
}
