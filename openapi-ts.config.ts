import { defineConfig } from '@hey-api/openapi-ts'

export default defineConfig({
  input: process.env.API_SPEC_URL ?? 'http://localhost:8080/openapi.json',
  output: {
    path: 'src/shared/api/generated',
  },
  plugins: ['@hey-api/typescript'],
})
