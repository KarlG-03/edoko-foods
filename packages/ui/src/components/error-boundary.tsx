import * as React from "react"

import { Button } from "./button"

interface ErrorBoundaryProps {
  children: React.ReactNode
  fallback?: React.ReactNode
}

interface ErrorBoundaryState {
  hasError: boolean
}

class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true }
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error("[ErrorBoundary] Uncaught render error", {
      error,
      componentStack: info.componentStack,
      timestamp: new Date().toISOString(),
    })
  }

  render() {
    if (!this.state.hasError) return this.props.children
    return this.props.fallback ?? <ErrorFallback />
  }
}

function ErrorFallback() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-background p-4">
      <div className="w-full max-w-md space-y-4 rounded-2xl border border-border bg-card p-8 text-center shadow-sm">
        <h1 className="text-xl font-semibold">Something went wrong</h1>
        <p className="text-sm text-muted-foreground">
          An unexpected error occurred. Reloading the page usually fixes it — if the problem
          persists, please try again later.
        </p>
        <Button onClick={() => window.location.reload()}>Reload page</Button>
      </div>
    </div>
  )
}

export { ErrorBoundary, ErrorFallback }
