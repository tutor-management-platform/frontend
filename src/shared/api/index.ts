import axios from 'axios'

if (!import.meta.env.VITE_API_URL) {
  console.warn('VITE_API_URL is not set. API requests will use relative URLs.')
}

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})
