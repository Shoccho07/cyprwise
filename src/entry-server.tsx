import { StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import { StaticRouter } from 'react-router'
import { App } from './app/App'
import { preloadPage } from './app/routes'

export { ALL_PATHS, getPageMeta, SEARCH_PATHS } from './app/seo'
export { BRAND } from './config/brand'

/** Used only while building. Turns one address into HTML. */
export async function renderPage(path: string): Promise<string> {
  await preloadPage(path)
  return renderToString(
    <StrictMode>
      <StaticRouter location={path}>
        <App />
      </StaticRouter>
    </StrictMode>,
  )
}
