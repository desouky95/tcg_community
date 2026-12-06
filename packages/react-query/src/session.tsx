"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  ApiClient,
  ApiRequestOptions,
  APIResponse,
  AuthSession,
  ExtendedUser,
} from "@tcg/api-contracts";
import { getQueryKey } from "@tcg/api-contracts";
import { createContext, useContext, useEffect } from "react";
import { queryKeys, withQueryKey } from "./query-keys";
import { bootstrapSession } from "@tcg/auth-client";

type SessionStatus = "loading" | "authenticated" | "anonymous" | "error";

type SessionContextValue = {
  user: ExtendedUser | null;
  status: SessionStatus;
  refresh: () => Promise<unknown>;
  establish: (authSession: AuthSession) => void;
  clearSession: () => void;
  client: ApiClient;
};

const SessionContext = createContext<SessionContextValue | null>(null);

type TcgSessionProviderProps = {
  onLogout?: () => void;
  onSessionChange?: (session: APIResponse<ExtendedUser | null>) => void;
  children: React.ReactNode;
  client: ApiClient;
  requestOptions?: ApiRequestOptions;
};
export const TcgSessionProvider = ({
  children,
  client,
  requestOptions,
  onSessionChange,
}: TcgSessionProviderProps) => {
  const queryClient = useQueryClient();
  // The session does not depend on the page URL: a URL-based key re-ran the session check on every filter change.
  const sessionQueryKey = withQueryKey(queryKeys.me, getQueryKey(undefined, requestOptions));
  const session = useQuery({
    queryKey: sessionQueryKey,
    queryFn: () => bootstrapSession(client, requestOptions),
    retry: false,
    staleTime: 60_000,
    refetchOnWindowFocus: true,
  });

  useEffect(() => {
    if (session.isSuccess && session.data) {
      onSessionChange?.(session.data.data);
    } else if (session.isSuccess && !session.data) {
      queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== queryKeys.me[0] });
      onSessionChange?.({ data: null });
    }
  }, [session.isFetching]);

  const user = session.data?.data.data ?? null;

  const status: SessionStatus = session.isPending
    ? "loading"
    : session.isError
      ? "error"
      : user
        ? "authenticated"
        : "anonymous";

  function establish(authSession: AuthSession) {
    queryClient.setQueryData(sessionQueryKey, authSession.user);
  }
  function clearSession() {
    queryClient.clear();
    queryClient.setQueryData(sessionQueryKey, null);
  }

  return (
    <SessionContext.Provider
      value={{
        user,
        status,
        refresh: session.refetch,
        establish,
        clearSession,
        client,
      }}
    >
      {children}
    </SessionContext.Provider>
  );
};

export function useTcgSession() {
  const session = useContext(SessionContext);

  if (!session) {
    throw new Error("useTcgSession must be used within TcgApiSessionProvider");
  }

  return session;
}
