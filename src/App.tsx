import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  Link,
  Outlet,
  RouterProvider,
  createRootRoute,
  createRoute,
  createRouter,
} from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';

const queryClient = new QueryClient();

const navItems = [
  { to: '/', labelKey: 'navigation.inventory' },
  { to: '/shopping', labelKey: 'navigation.shopping' },
  { to: '/stats', labelKey: 'navigation.stats' },
  { to: '/household', labelKey: 'navigation.household' },
] as const;

function RootLayout() {
  const { t } = useTranslation();

  return (
    <div className="flex min-h-dvh flex-col bg-neutral-50 text-base text-neutral-900">
      <header className="border-b border-neutral-200 bg-white px-4 py-3">
        <div className="mx-auto max-w-lg">
          <h1 className="text-xl font-semibold">{t('common.appName')}</h1>
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col gap-2 px-4 py-6">
        <Outlet />
      </main>
      <nav
        aria-label={t('navigation.ariaLabel')}
        className="sticky bottom-0 border-t border-neutral-200 bg-white"
      >
        <div className="mx-auto grid max-w-lg grid-cols-4 gap-2 px-2 py-2">
          {navItems.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              activeOptions={{ exact: item.to === '/' }}
              activeProps={{
                'aria-current': 'page',
                className: 'bg-neutral-900 text-white hover:bg-neutral-800',
              }}
              inactiveProps={{
                className: 'text-neutral-700 hover:bg-neutral-100',
              }}
              className="flex min-h-11 min-w-11 items-center justify-center rounded-md px-2 text-center text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900"
            >
              {t(item.labelKey)}
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}

function SectionPlaceholder({
  titleKey,
  emptyTitleKey,
  emptyDescriptionKey,
}: {
  titleKey:
    | 'inventory.title'
    | 'shopping.title'
    | 'stats.title'
    | 'household.title';
  emptyTitleKey:
    | 'inventory.emptyTitle'
    | 'shopping.emptyTitle'
    | 'stats.emptyTitle'
    | 'household.emptyTitle';
  emptyDescriptionKey?: 'inventory.emptyDescription';
}) {
  const { t } = useTranslation();

  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-lg font-semibold">{t(titleKey)}</h2>
      <p className="text-neutral-700">{t(emptyTitleKey)}</p>
      {emptyDescriptionKey ? (
        <p className="text-neutral-600">{t(emptyDescriptionKey)}</p>
      ) : null}
    </section>
  );
}

const rootRoute = createRootRoute({
  component: RootLayout,
});

const inventoryRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  component: () => (
    <SectionPlaceholder
      titleKey="inventory.title"
      emptyTitleKey="inventory.emptyTitle"
      emptyDescriptionKey="inventory.emptyDescription"
    />
  ),
});

const shoppingRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/shopping',
  component: () => (
    <SectionPlaceholder
      titleKey="shopping.title"
      emptyTitleKey="shopping.emptyTitle"
    />
  ),
});

const statsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/stats',
  component: () => (
    <SectionPlaceholder
      titleKey="stats.title"
      emptyTitleKey="stats.emptyTitle"
    />
  ),
});

const householdRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/household',
  component: () => (
    <SectionPlaceholder
      titleKey="household.title"
      emptyTitleKey="household.emptyTitle"
    />
  ),
});

const routeTree = rootRoute.addChildren([
  inventoryRoute,
  shoppingRoute,
  statsRoute,
  householdRoute,
]);

const router = createRouter({ routeTree });

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  );
}
