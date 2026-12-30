import { useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  RouterProvider,
  createRootRouteWithContext,
  createRoute,
  createRouter,
  useNavigate,
} from '@tanstack/react-router';
import {
  AlertCircle,
  BarChart3,
  Home,
  Package,
  ShoppingCart,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { AppShell } from '@/components/shell/app-shell';
import { EmptyState } from '@/components/shell/empty-state';

const queryClient = new QueryClient();

interface RouterContext {
  notice: string | null;
  onNotice: (message: string | null) => void;
}

const rootRoute = createRootRouteWithContext<RouterContext>()({
  component: RootLayout,
});

function RootLayout() {
  const { notice, onNotice } = rootRoute.useRouteContext();
  return <AppShell notice={notice} onNotice={onNotice} />;
}

function useDeferredNotice() {
  const { t } = useTranslation();
  const { onNotice } = rootRoute.useRouteContext();
  return (actionLabel: string) => {
    onNotice(t('shell.comingSoonAction', { action: actionLabel }));
  };
}

function NeedsAttentionScreen() {
  const { t } = useTranslation();
  const notifyDeferred = useDeferredNotice();
  return (
    <EmptyState
      icon={AlertCircle}
      title={t('needsAttention.emptyTitle')}
      description={t('needsAttention.emptyDescription')}
      actionLabel={t('needsAttention.emptyAction')}
      onAction={() => notifyDeferred(t('needsAttention.emptyAction'))}
    />
  );
}

function InventoryScreen() {
  const { t } = useTranslation();
  const notifyDeferred = useDeferredNotice();
  return (
    <EmptyState
      icon={Package}
      title={t('inventory.emptyTitle')}
      description={t('inventory.emptyDescription')}
      actionLabel={t('inventory.emptyAction')}
      onAction={() => notifyDeferred(t('inventory.emptyAction'))}
    />
  );
}

function ShoppingScreen() {
  const { t } = useTranslation();
  const notifyDeferred = useDeferredNotice();
  return (
    <EmptyState
      icon={ShoppingCart}
      title={t('shopping.emptyTitle')}
      description={t('shopping.emptyDescription')}
      actionLabel={t('shopping.emptyAction')}
      onAction={() => notifyDeferred(t('shopping.emptyAction'))}
    />
  );
}

function StatsScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  return (
    <EmptyState
      icon={BarChart3}
      title={t('stats.emptyTitle')}
      description={t('stats.emptyDescription')}
      actionLabel={t('stats.emptyAction')}
      onAction={() => {
        void navigate({ to: '/inventory' });
      }}
    />
  );
}

function HouseholdScreen() {
  const { t } = useTranslation();
  const notifyDeferred = useDeferredNotice();
  return (
    <EmptyState
      icon={Home}
      title={t('household.emptyTitle')}
      description={t('household.emptyDescription')}
      actionLabel={t('household.emptyAction')}
      onAction={() => notifyDeferred(t('household.emptyAction'))}
    />
  );
}

const needsAttentionRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  component: NeedsAttentionScreen,
});

const inventoryRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/inventory',
  component: InventoryScreen,
});

const shoppingRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/shopping',
  component: ShoppingScreen,
});

const statsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/stats',
  component: StatsScreen,
});

const householdRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/household',
  component: HouseholdScreen,
});

const routeTree = rootRoute.addChildren([
  needsAttentionRoute,
  inventoryRoute,
  shoppingRoute,
  statsRoute,
  householdRoute,
]);

const router = createRouter({
  routeTree,
  context: {
    notice: null,
    onNotice: () => undefined,
  },
});

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}

export function App() {
  const [notice, setNotice] = useState<string | null>(null);

  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider
        router={router}
        context={{ notice, onNotice: setNotice }}
      />
    </QueryClientProvider>
  );
}
