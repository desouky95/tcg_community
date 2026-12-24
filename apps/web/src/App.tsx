import {
  createRoutesFromElements,
  matchRoutes,
  Navigate,
  Outlet,
  Route,
  useLocation,
  useRoutes,
} from "react-router-dom";
import { buildLoginUrl } from "@tcg/auth-client";
import { BrandLoader } from "@tcg/ui-web";
import { ThemeProvider } from "./components/ThemeProvider";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminCollections from "./pages/admin/AdminCollections/AdminCollections";
import AdminCategories from "./pages/admin/AdminCategories/AdminCategories";
import AdminCategoryFormPage from "./pages/admin/AdminCategories/AdminCategoryFormPage";
import toast, { Toaster } from "react-hot-toast";
import { Dashboard } from "./pages/Dashboard";
import CollectionEdit from "./pages/CollectionEdit";
import Profile from "./pages/Profile";
import ProfileEdit from "./pages/ProfileEdit";
import AccountSettings from "./pages/AccountSettings";
import DeleteDeactivated from "./pages/DeleteDeactivated";
import SharedCollection from "./pages/SharedCollection";
import { ProtectedPageContext } from "./lib/protected-page";
import Swapping from "./pages/Swapping";
import MyCollections from "./pages/MyCollections";

function RedirectToLogin() {
  const location = useLocation();

  useEffect(() => {
    const returnTo = `${location.pathname}${location.search}${location.hash}`;

    window.location.assign(
      buildLoginUrl(import.meta.env.VITE_PUBLIC_WEB_URL, returnTo)
    );
  }, [location.hash, location.pathname, location.search]);

  return <BrandLoader fullScreen label="Redirecting to sign in…" />;
}
function RedirectPublicAuth({ page }: { page: "login" | "signup" | "verify-otp" | "login/otp" | "forgot-password" }) {
  const location = useLocation();
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    params.set("destination", "collector");
    if (!params.has("returnTo")) params.set("returnTo", "/dashboard");
    if (page === "verify-otp" && typeof location.state?.mobile === "string") params.set("mobile", location.state.mobile);
    const url = new URL(`/${page}`, import.meta.env.VITE_PUBLIC_WEB_URL);
    url.search = params.toString();
    window.location.replace(url.toString());
  }, [location.search, location.state, page]);
  return <BrandLoader fullScreen label="Redirecting to authentication…" />;
}
const ProtectedRoute = ({ requireAdmin }: { requireAdmin?: boolean }) => {
  const { status, user } = useTcgSession();

  if (requireAdmin && user?.role === "user") {
    return <p>You are not authorized to view this page</p>;
  }
  if (status === "loading") {
    return <BrandLoader fullScreen label="Restoring your session…" />;
  }

  if (status === "error") {
    return <p role="alert">We could not verify your session.</p>;
  }

  if (status === "anonymous") {
    return <RedirectToLogin />;
  }

  return (
    <ProtectedPageContext.Provider value={true}>
      <Outlet />
    </ProtectedPageContext.Provider>
  );
};

import {
  MutationCache,
  QueryCache,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { AxiosError } from "axios";
import { useEffect } from "react";
import { ApiHooksProvider, SessionWrapper } from "./providers/ApiHooksProvider";
import Checklists from "./pages/Checklists";
import CategoryDetail from "./pages/CategoryDetail";
import { Collection } from "./pages/Collection";
import { useTcgSession } from "@tcg/react-query";
import AdminLayout from "./components/AdminLayout";
import { AdminScrapper } from "./pages/admin/AdminScrapper/AdminScrapper";
import { CollectionAddForm } from "./components/molecules/CollectionAddForm/CollectionAddForm";
import { CollectionEditForm } from "./components/molecules/CollectionEditForm/CollectionEditForm";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      retry: 1,
    },
  },
  queryCache: new QueryCache({
    onError(error) {
      const message =
        error instanceof AxiosError
          ? error.response?.data?.message
          : error.message;
      console.log(message);
      // toast.error()
    },
  }),
  mutationCache: new MutationCache({
    onError(error, _variables, _context, mutation) {
      // Mutations that show their own translated feedback opt out of this generic toast.
      if (mutation.meta?.quietErrors) return;
      let message = "";
      if (!(error instanceof AxiosError)) {
        message = error.message;
      } else {
        message = error.response?.data.errors?.[0]?.message;
      }
      if (!message) return;
      console.log({ message });
      toast.error(message);
    },
  }),
});

function RetiredMarketplace() {
  return (
    <section className="mx-auto max-w-2xl py-24 text-center">
      <p className="ui-kicker">RETIRED</p>
      <h1 className="mt-3 text-4xl font-display">
        Marketplace listings are no longer available.
      </h1>
      <p className="mt-4 text-muted-foreground">
        Next Pull is focused on checklists now. Official products live in the
        public store.
      </p>
    </section>
  );
}

const routes = createRoutesFromElements(
  <>
    <Route
      path="/shared/collection/:token"
      handle="Shared Collection"
      element={<SharedCollection />}
    />
    <Route
      path="/collectors/:userId/collections/:checklistId"
      handle="Public Collection"
      element={<SharedCollection />}
    />
    <Route path="/login" handle="Sign In" element={<RedirectPublicAuth page="login" />} />
    <Route path="/signup" handle="Sign Up" element={<RedirectPublicAuth page="signup" />} />
    <Route
      path="/verify-otp"
      handle="Verify Code"
      element={<RedirectPublicAuth page="verify-otp" />}
    />
    <Route
      path="/login/otp"
      handle="Sign In with a Code"
      element={<RedirectPublicAuth page="login/otp" />}
    />
    <Route
      path="/delete-deactivated"
      handle="Delete Deactivated Account"
      element={<DeleteDeactivated />}
    />
    <Route path="/forgot-password" handle="Reset Password" element={<RedirectPublicAuth page="forgot-password" />} />
    {/* Public browsing: guests read, signing in unlocks tracking. */}
    <Route path="/" handle="Dashboard" element={<Dashboard />} />
    <Route path="/dashboard" handle="Dashboard" element={<Dashboard />} />
    <Route path="/checklists/*" handle="Catalogues" element={<Checklists />} />
    <Route path="/s/:categoryId" handle="Category" element={<CategoryDetail />} />
    <Route path="/collection/:id" handle="Collection" element={<Collection />} />
    <Route path="/profile/:id" handle="Collector Profile" element={<Profile />} />
    <Route element={<Outlet />}>
      <Route element={<ProtectedRoute />}>
        <Route path="/my-collections" handle="My Collections" element={<MyCollections />} />
        <Route
          path="/marketplace/*"
          handle="Marketplace"
          element={<RetiredMarketplace />}
        />

        <Route
          path="/collection/:id/edit"
          handle="Edit Collection"
          element={<CollectionEdit />}
        />
        <Route path="/profile" handle="My Profile" element={<Profile />} />
        <Route path="/profile/edit" handle="Edit Profile" element={<ProfileEdit />} />
        <Route path="/settings" handle="Account Settings" element={<AccountSettings />} />
        <Route path="/swapping" handle="Swaps" element={<Swapping />} />
        <Route path="/chat/*" element={<Navigate to="/" replace />} />
      </Route>

      {/* Admin Routes */}
      <Route element={<ProtectedRoute requireAdmin />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index handle="Admin Overview" element={<AdminDashboard />} />
          <Route path="users" handle="Admin Members" element={<AdminUsers />} />
          <Route
            path="collections"
            handle="Admin Checklists"
            element={<AdminCollections />}
          />
          <Route
            path="collections/new"
            handle="Create Checklist"
            element={<CollectionAddForm />}
          />
          <Route
            path="collections/:id/edit"
            handle="Edit Checklist"
            element={<CollectionEditForm />}
          />
          <Route
            path="categories"
            handle="Admin Taxonomy"
            element={<AdminCategories />}
          />
          <Route
            path="categories/new"
            handle="Create Category"
            element={<AdminCategoryFormPage />}
          />
          <Route
            path="categories/:id/edit"
            handle="Edit Category"
            element={<AdminCategoryFormPage />}
          />
          <Route path="scrapper" handle="Admin Scraper" element={<AdminScrapper />} />
        </Route>
      </Route>
    </Route>
  </>,
);

function AppRoutes() {
  const location = useLocation();
  const pageTitle = matchRoutes(routes, location)?.at(-1)?.route.handle;

  useEffect(() => {
    document.title = pageTitle ? `${pageTitle} | Collector Disk` : "Collector Disk";
  }, [pageTitle]);

  return useRoutes(routes);
}

function App() {
  const location = useLocation();
  return (
    <>
      <QueryClientProvider client={queryClient}>
        <SessionWrapper>
          <ApiHooksProvider>
            <ThemeProvider defaultTheme="system" storageKey="tcg-theme">
              <div className="min-h-screen bg-background text-foreground transition-colors duration-200 h-px">
                <Toaster position="top-right" />

                <AppRoutes key={location.key} />
              </div>
            </ThemeProvider>
            <ReactQueryDevtools initialIsOpen={false} />
          </ApiHooksProvider>
        </SessionWrapper>
      </QueryClientProvider>
    </>
  );
}

export default App;
