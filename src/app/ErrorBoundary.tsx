import { Component, type ReactNode } from 'react'
import { clearAllStored } from '../utils/storage'

export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  override render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className="wrap max-w-2xl py-20">
        <h1 className="text-3xl">This page could not be shown</h1>
        <p className="mt-3 text-muted">
          Reload the page first. If that does not help, erase your saved answers and try again.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>
            Reload the page
          </button>
          <button
            type="button"
            className="btn btn-quiet"
            onClick={() => {
              clearAllStored()
              window.location.reload()
            }}
          >
            Erase saved answers and reload
          </button>
        </div>
      </div>
    )
  }
}
