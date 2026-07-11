import type { CreateClientConfig } from './generated/client.gen'
import { apiClient } from './axios'

// Called on generated-client init. Inject the shared apiClient instance so its
// interceptors (token refresh, error toast) and `withCredentials` apply to every SDK call.
export const createClientConfig: CreateClientConfig = (config) => ({
  ...config,
  axios: apiClient,
})
