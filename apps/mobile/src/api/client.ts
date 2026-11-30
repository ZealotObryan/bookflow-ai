import * as SecureStore from "expo-secure-store";

export const API_BASE_URL = (process.env.EXPO_PUBLIC_API_BASE_URL ?? "").replace(/\/$/, "");
const REFRESH_KEY = "bookflow.native.refresh.v1";
const BUSINESS_KEY = "bookflow.native.business.v1";

export type ApiError = Error & { status?: number };

export type TokenResponse = {
  access_token: string;
  token_type: "bearer";
  expires_in: number;
  refresh_token: string;
};

export async function saveRefreshToken(token: string): Promise<void> {
  await SecureStore.setItemAsync(REFRESH_KEY, token, {
    keychainAccessible: SecureStore.WHEN_UNLOCKED,
  });
}

export async function readRefreshToken(): Promise<string | null> {
  return SecureStore.getItemAsync(REFRESH_KEY);
}

export async function clearRefreshToken(): Promise<void> {
  await SecureStore.deleteItemAsync(REFRESH_KEY);
}

export async function saveSelectedBusinessId(id: string): Promise<void> {
  await SecureStore.setItemAsync(BUSINESS_KEY, id);
}

export async function readSelectedBusinessId(): Promise<string | null> {
  return SecureStore.getItemAsync(BUSINESS_KEY);
}

export async function clearSelectedBusinessId(): Promise<void> {
  await SecureStore.deleteItemAsync(BUSINESS_KEY);
}

async function parseResponse<T>(response: Response): Promise<T> {
  if (response.status === 204) return undefined as T;
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const detail =
      payload && typeof payload.detail === "string"
        ? payload.detail
        : "Something went wrong. Please try again.";
    const error = new Error(detail) as ApiError;
    error.status = response.status;
    throw error;
  }
  return payload as T;
}

export async function publicRequest<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  if (!API_BASE_URL) {
    throw new Error("The mobile API address has not been configured.");
  }
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      ...init.headers,
    },
  });
  return parseResponse<T>(response);
}

export async function refreshNativeSession(
  refreshToken: string,
): Promise<TokenResponse> {
  return publicRequest<TokenResponse>("/auth/mobile/refresh", {
    method: "POST",
    body: JSON.stringify({ refresh_token: refreshToken }),
  });
}

export async function authenticatedRequest<T>(
  path: string,
  accessToken: string,
  init: RequestInit = {},
): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
      ...init.headers,
    },
  });
  return parseResponse<T>(response);
}
