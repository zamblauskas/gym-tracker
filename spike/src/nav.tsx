// Tab bar + one navigation stack per tab.
import { createContext, useContext } from 'react'
import type { Id } from './data/model'

export type Tab = 'today' | 'library' | 'history'

export type Route =
  | { name: 'today' }
  | { name: 'library' }
  | { name: 'history' }
  | { name: 'gym'; gymId: Id }
  | { name: 'program'; programId: Id }
  | { name: 'routine'; routineId: Id }
  | { name: 'variant'; variantId: Id }
  | { name: 'exercise'; exerciseId: Id }
  | { name: 'session'; sessionId: Id }

export type Nav = {
  push: (route: Route) => void
  pop: () => void
  /** Title of the screen below the top one. Used as the back label. */
  backLabel: string | undefined
}

export const NavContext = createContext<Nav | null>(null)

export const useNav = (): Nav => {
  const nav = useContext(NavContext)
  if (!nav) throw new Error('useNav must be used inside NavContext')
  return nav
}
