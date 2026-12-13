import { createBrowserRouter, createHashRouter, createMemoryRouter } from 'react-router-dom'
import { STATIC_SITE } from '@/lib/staticSite'
import { routes } from './routes'

export function createAppRouter() {
  return STATIC_SITE ? createHashRouter(routes) : createBrowserRouter(routes)
}

export function createTestRouter(initialEntries: string[]) {
  return createMemoryRouter(routes, { initialEntries })
}
