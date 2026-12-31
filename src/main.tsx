import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { BrowserRouter, MemoryRouter } from 'react-router'
import { App } from './app/App'
import { preloadPage } from './app/routes'
import './styles/index.css'

const root = document.getElementById('root') as HTMLElement
// "memory" is only for single-file previews, where the address bar is not ours to change.
const memory = import.meta.env.VITE_ROUTER === 'memory'
const app = (
  <StrictMode>
    {memory ? (
      <MemoryRouter>
        <App />
      </MemoryRouter>
    ) : (
      <BrowserRouter>
        <App />
      </BrowserRouter>
    )}
  </StrictMode>
)

void preloadPage(memory ? '/' : window.location.pathname).then(() => {
  if (root.hasChildNodes()) hydrateRoot(root, app)
  else createRoot(root).render(app)
})
