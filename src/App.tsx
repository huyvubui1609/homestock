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
  FolderTree,
  Home,
  Loader2,
  MapPin,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { LoginView } from '@/components/auth/login-view';
import { PrivacyPolicyView } from '@/components/legal/privacy-policy-view';
import { ActiveInvitesList } from '@/components/household/active-invites-list';
import { CreateInviteDialog } from '@/components/household/create-invite-dialog';
import { JoinInviteView } from '@/components/household/join-invite-view';
import { MemberList } from '@/components/household/member-list';
import { CategoryManager } from '@/components/taxonomy/category-manager';
import { LocationManager } from '@/components/taxonomy/location-manager';
import { PersonManager } from '@/components/taxonomy/person-manager';
import { InventoryView } from '@/components/inventory/inventory-view';
import { ShoppingView } from '@/components/shopping/shopping-view';
import { NeedsAttentionView } from '@/components/dashboard/needs-attention-view';
import { StatisticsView } from '@/components/statistics/statistics-view';
import { AppShell } from '@/components/shell/app-shell';
import { EmptyState } from '@/components/shell/empty-state';
import { AuthProvider } from '@/context/auth-context';
import { HouseholdProvider } from '@/context/household-context';
import { UndoProvider } from '@/context/undo-context';
import { OfflineSyncProvider } from '@/context/offline-sync-context';
import { useHousehold } from '@/hooks/use-household';
import { useAuth } from '@/hooks/use-auth';
import { cn } from '@/lib/utils';
import { requestPersistentStorage } from '@/lib/offline-queue';

const queryClient = new QueryClient({
  defaultOptions: { mutations: { networkMode: 'always', retry: 0 } },
});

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

  if (
    pathname === '/login' ||
    pathname === '/privacy' ||
    pathname.startsWith('/join')
  ) {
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
  return <NeedsAttentionView />;
}

function InventoryScreen() {
  return <InventoryView />;
}

function ShoppingScreen() {
  return <ShoppingView />;
}

function StatsScreen() {
  return <StatisticsView />;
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

  const subTabs: { id: HouseholdSubTab; label: string; icon: typeof Users }[] =
    [
      { id: 'members', label: t('taxonomy.tabs.members'), icon: Users },
      {
        id: 'categories',
        label: t('taxonomy.tabs.categories'),
        icon: FolderTree,
      },
      { id: 'locations', label: t('taxonomy.tabs.locations'), icon: MapPin },
      { id: 'persons', label: t('taxonomy.tabs.persons'), icon: UserCheck },
    ];

  return (
    <div className="space-y-6">
      {/* Household Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">
            {currentHousehold?.name}
          </h1>
          <p className="text-sm text-ink-secondary">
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
            className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-control bg-accent px-4 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-hover active:bg-accent-active"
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
        className="flex items-center gap-1.5 overflow-x-auto border-b border-line pb-1"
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
                'inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-2 rounded-control px-3.5 text-sm font-semibold transition-colors sm:px-4',
                isActive
                  ? 'border border-accent/40 bg-accent-soft text-accent shadow-xs'
                  : 'border border-transparent text-ink-secondary hover:bg-surface hover:text-ink',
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
  const { t } = useTranslation();
  const navigate = useNavigate();
  return (
    <div className="min-h-dvh bg-canvas">
      <LoginView
        onSuccess={() => {
          void navigate({ to: '/' });
        }}
      />
      <div className="absolute right-0 bottom-4 left-0 flex justify-center">
        <button
          type="button"
          onClick={() => void navigate({ to: '/privacy' })}
          className="inline-flex min-h-11 items-center justify-center px-4 text-sm font-medium text-ink-secondary hover:text-ink"
        >
          {t('privacy.title')}
        </button>
      </div>
    </div>
  );
}

function PrivacyPolicyScreen() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  return (
    <PrivacyPolicyView
      onBack={() => {
        void navigate({ to: isAuthenticated ? '/' : '/login' });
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

const privacyRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/privacy',
  component: PrivacyPolicyScreen,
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
  privacyRoute,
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
    <UndoProvider householdId={currentHouseholdId}>{children}</UndoProvider>
  );
}
