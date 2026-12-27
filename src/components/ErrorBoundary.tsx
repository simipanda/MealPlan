import { Component, type ReactNode } from 'react'
import { LoadError } from './LoadError'

/** Shows a way back instead of a blank screen if a page breaks. */
export class ErrorBoundary extends Component<
  { children: ReactNode },
  { message: string | null }
> {
  state = { message: null }

  static getDerivedStateFromError(error: unknown) {
    return { message: error instanceof Error ? error.message : 'Unknown error' }
  }

  render() {
    if (this.state.message === null) return this.props.children
    return <LoadError message={this.state.message} />
  }
}
