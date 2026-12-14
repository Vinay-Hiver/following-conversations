// Home and the Admin panel, switched from the Main nav (Conversations and Admin Panel). Both read their inboxes from data files:
// the Home page from src/pages/HomePage/homeData.ts, the Admin panel from src/pages/SharedInboxes/data.ts.
import { useEffect, useState } from 'react'
import { Agentation } from 'agentation'
import { HomePage } from './pages/HomePage'
import { PriorityPage } from './pages/PriorityPage'
import { SharedInboxesPage } from './pages/SharedInboxes'

type Page = 'home' | 'admin' | 'priority'

const pageFromLocation = (): Page =>
  window.location.pathname.replace(/\/+$/, '') === '/priority' ? 'priority' : 'home'

export default function App() {
  const [page, setPage] = useState<Page>(pageFromLocation)

  useEffect(() => {
    const onPopState = () => setPage(pageFromLocation())
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  // Only Conversations and Admin Panel have a page; /priority opens the Phase E prioritization prototype.
  const onNavChange = (id: string) => {
    if (id === 'admin') {
      if (window.location.pathname !== '/') window.history.pushState(null, '', '/')
      setPage('admin')
    } else if (id === 'conversations') {
      if (window.location.pathname !== '/') window.history.pushState(null, '', '/')
      setPage('home')
    }
  }

  const goHome = () => {
    window.history.pushState(null, '', '/')
    setPage('home')
  }

  return (
    <>
      {page === 'priority' ? (
        <PriorityPage onNavigateHome={goHome} />
      ) : page === 'admin' ? (
        <SharedInboxesPage onNavChange={onNavChange} />
      ) : (
        <HomePage onNavChange={onNavChange} />
      )}
      {/* Agentation: a feedback toolbar for annotating the UI for AI agents. Dev only. */}
      {import.meta.env.DEV && <Agentation />}
    </>
  )
}
