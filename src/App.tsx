import { useEffect, useState, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  Outlet,
  RouterProvider,
  createRootRouteWithContext,
  createRoute,
  createRouter,
  useNavigate,
  useRouterState,
} from '@tanstack/react-router';
import {
  AlertCircle,
  BarChart3,
  FolderTree,
  Home,
  Loader2,
  MapPin,
  ShoppingCart,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { LoginView } from '@/components/auth/login-view';
import { ActiveInvitesList } from '@/components/household/active-invites-list';
import { CreateInviteDialog } from '@/components/household/create-invite-dialog';
import { JoinInviteView } from '@/components/household/join-invite-view';
import { MemberList } from '@/components/household/member-list';
import { CategoryManager } from '@/components/taxonomy/category-manager';
import { LocationManager } from '@/components/taxonomy/location-manager';
import { PersonManager } from '@/components/taxonomy/person-manager';
import { InventoryView } from '@/components/inventory/inventory-view';
import { AppShell } from '@/components/shell/app-shell';
import { EmptyState } from '@/components/shell/empty-state';
import { AuthProvider } from '@/context/auth-context';
import { HouseholdProvider } from '@/context/household-context';
import { UndoProvider } from '@/context/undo-context';
import { OfflineSyncProvider } from '@/context/offline-sync-context';
import { useHousehold } from '@/hooks/use-household';
import { cn } from '@/lib/utils';
import { requestPersistentStorage } from '@/lib/offline-queue';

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
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  });

  if (pathname === '/login' || pathname.startsWith('/join')) {
    return <Outlet />;
  }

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
  return <InventoryView />;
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

type HouseholdSubTab = 'members' | 'categories' | 'locations' | 'persons';

function HouseholdScreen() {
  const { t } = useTranslation();
  const { currentHousehold, currentHouseholdId, households, isLoading } =
    useHousehold();
  const notifyDeferred = useDeferredNotice();
  const [activeTab, setActiveTab] = useState<HouseholdSubTab>('members');
  const [isInviteDialogOpen, setIsInviteDialogOpen] = useState(false);

  if (isLoading) {
    return (
      <div className="flex min-h-48 items-center justify-center py-12 text-ink-muted">
        <Loader2 className="size-6 animate-spin" aria-hidden="true" />
      </div>
    );
  }

  if (!currentHouseholdId || households.length === 0) {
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

  const isAdminOrOwner =
    currentHousehold?.role === 'owner' || currentHousehold?.role === 'admin';

  const subTabs: { id: HouseholdSubTab; label: string; icon: typeof Users }[] = [
    { id: 'members', label: t('taxonomy.tabs.members'), icon: Users },
    { id: 'categories', label: t('taxonomy.tabs.categories'), icon: FolderTree },
    { id: 'locations', label: t('taxonomy.tabs.locations'), icon: MapPin },
    { id: 'persons', label: t('taxonomy.tabs.persons'), icon: UserCheck },
  ];

  return (
    <div className="space-y-6">
      {/* Household Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-ink text-xl sm:text-2xl font-bold tracking-tight">
            {currentHousehold?.name}
          </h1>
          <p className="text-ink-secondary text-sm">
            {t('household.switcher.memberCount', {
              count: currentHousehold?.member_count ?? 1,
            })}
            {' · '}
            <span className="font-medium text-accent">
              {t(`household.roles.${currentHousehold?.role ?? 'member'}`)}
            </span>
          </p>
        </div>

        {isAdminOrOwner && activeTab === 'members' && (
          <button
            type="button"
            onClick={() => setIsInviteDialogOpen(true)}
            className="bg-accent text-on-accent hover:bg-accent-hover active:bg-accent-active rounded-control inline-flex min-h-11 items-center justify-center gap-2 px-4 text-sm font-semibold transition-colors cursor-pointer"
          >
            <UserPlus className="size-4" aria-hidden="true" />
            <span>{t('household.invites.createInvite')}</span>
          </button>
        )}
      </div>

      {/* Segmented Sub-navigation Tabs */}
      <div
        role="tablist"
        aria-label={t('taxonomy.tabs.members')}
        className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-line"
      >
        {subTabs.map((tab) => {
          const isActive = activeTab === tab.id;
          const TabIcon = tab.icon;

          return (
            <button
              key={tab.id}
              role="tab"
              aria-selected={isActive}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                'min-h-11 inline-flex items-center gap-2 px-3.5 sm:px-4 rounded-control text-sm font-semibold transition-colors shrink-0 cursor-pointer',
                isActive
                  ? 'bg-accent-soft text-accent border border-accent/40 shadow-xs'
                  : 'text-ink-secondary hover:text-ink hover:bg-surface border border-transparent',
              )}
            >
              <TabIcon className="size-4" aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {activeTab === 'members' && (
        <div className="space-y-6">
          <MemberList householdId={currentHouseholdId} />

          {isAdminOrOwner && (
            <ActiveInvitesList
              householdId={currentHouseholdId}
              onOpenCreateDialog={() => setIsInviteDialogOpen(true)}
            />
          )}

          <CreateInviteDialog
            isOpen={isInviteDialogOpen}
            onClose={() => setIsInviteDialogOpen(false)}
            householdId={currentHouseholdId}
          />
        </div>
      )}

      {activeTab === 'categories' && (
        <CategoryManager
          householdId={currentHouseholdId}
          isAdminOrOwner={isAdminOrOwner}
        />
      )}

      {activeTab === 'locations' && (
        <LocationManager
          householdId={currentHouseholdId}
          isAdminOrOwner={isAdminOrOwner}
        />
      )}

      {activeTab === 'persons' && (
        <PersonManager
          householdId={currentHouseholdId}
          isAdminOrOwner={isAdminOrOwner}
        />
      )}
    </div>
  );
}

function LoginScreen() {
  const navigate = useNavigate();
  return (
    <LoginView
      onSuccess={() => {
        void navigate({ to: '/' });
      }}
    />
  );
}

function JoinScreen() {
  const { token } = joinRoute.useParams();
  return <JoinInviteView token={token} />;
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

const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/login',
  component: LoginScreen,
});

const joinRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/join/$token',
  component: JoinScreen,
});

const routeTree = rootRoute.addChildren([
  needsAttentionRoute,
  inventoryRoute,
  shoppingRoute,
  statsRoute,
  householdRoute,
  loginRoute,
  joinRoute,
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

  useEffect(() => {
    void requestPersistentStorage();
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <OfflineSyncProvider>
        <AuthProvider>
          <HouseholdProvider>
            <UndoRoot>
              <RouterProvider
                router={router}
                context={{ notice, onNotice: setNotice }}
              />
            </UndoRoot>
          </HouseholdProvider>
        </AuthProvider>
      </OfflineSyncProvider>
    </QueryClientProvider>
  );
}

function UndoRoot({ children }: { children: ReactNode }) {
  const { currentHouseholdId } = useHousehold();
  return (
    <UndoProvider householdId={currentHouseholdId}>
      {children}
    </UndoProvider>
  );
}
