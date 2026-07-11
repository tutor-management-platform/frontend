import { defineConfig } from '@hey-api/openapi-ts'

export default defineConfig({
  input: './openapi.json',
  output: {
    path: 'src/shared/api/generated',
  },
  plugins: [
    // baseUrl: false → don't bake the spec's server URL into the client; defer to
    // apiClient.defaults.baseURL (VITE_API_URL) via the injected axios instance.
    { name: '@hey-api/client-axios', baseUrl: false, runtimeConfigPath: './src/shared/api/hey-api.ts' },
    'zod',
    { name: '@hey-api/sdk', validator: true },
  ],
})
