import "server-only";
import {
  createApiClient,
  type APIResponse,
  type QueryInput,
  type User,
} from "@tcg/api-contracts";

export const API_URL =
  process.env.PUBLIC_WEB_API_URL ??
  process.env.NEXT_PUBLIC_API_URL ??
  "http://localhost:3333/api/v1";
export function createServerApiClient(query?: QueryInput) {
  return createApiClient({
    baseURL: API_URL,
    getDefaultQuery: () => query,
    withCredentials: true,
  });
}

export async function getStorefrontUser(cookie: string) {
  const response = await createServerApiClient().http.get<
    APIResponse<Pick<User, "id" | "username" | "blocked">>
  >("/auth/me", {
    headers: { cookie },
    maxRedirects: 0,
    validateStatus: (status) => status === 200 || status === 401,
  });
  if (response.status === 401) return null;
  const user = response.data?.data;
  if (!user || !Number.isSafeInteger(user.id))
    throw new Error("Invalid storefront session response");
  return user;
}

export async function getStorefrontUserId(cookie: string) {
  return (await getStorefrontUser(cookie))?.id ?? null;
}
