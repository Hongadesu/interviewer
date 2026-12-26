import { useEffect, useState } from 'react'
import { MoonIcon, PlusIcon, SunIcon } from 'lucide-react'
import { NavLink, Outlet, useMatch } from 'react-router'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { saveTheme, selectTheme, themeToggled } from '@/app/theme-slice'
import { Button } from '@/components/ui/button'
import { Toaster } from '@/components/ui/sonner'
import { ApplicationDetailPanel } from '@/features/applications/application-detail-panel'
import { CreateApplication } from '@/features/applications/create-application'
import { HelpButton } from '@/features/onboarding/help-button'
import { Onboarding } from '@/features/onboarding/onboarding'
import { cn } from '@/lib/utils'
import { MAIN_ID } from './focus-main'

export interface LayoutContext {
  onCreate: () => void
  onShowGuides: () => void
}

const links = [
  { to: '/', label: '今天' },
  { to: '/board', label: '看板' },
  { to: '/calendar', label: '行事曆' },
  { to: '/settings', label: '設定' },
  { to: '/about', label: '關於' }
]

export function RootLayout(): React.JSX.Element {
  const theme = useAppSelector(selectTheme)
  const dispatch = useAppDispatch()
  const isBoard = useMatch('/board') !== null
  const [isCreating, setIsCreating] = useState(false)
  const [isHelpOpen, setIsHelpOpen] = useState(false)
  const context: LayoutContext = {
    onCreate: () => setIsCreating(true),
    onShowGuides: () => setIsHelpOpen(true)
  }

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    saveTheme(theme)
  }, [theme])

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent): void {
      const isShortcut = (event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey
      if (!isShortcut || event.key.toLowerCase() !== 'n') return
      event.preventDefault()
      // Stacking on another dialog could hide unsaved input.
      if (!document.querySelector('[role="dialog"], [role="alertdialog"]')) setIsCreating(true)
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  return (
    <div className="flex h-screen flex-col">
      <header className="flex items-center gap-4 border-b px-6 py-3">
        <nav className="flex flex-1 gap-4 text-sm">
          {links.map(({ to, label }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                cn('text-muted-foreground', isActive && 'font-medium text-foreground')
              }
            >
              {label}
            </NavLink>
          ))}
        </nav>
        <HelpButton isOpen={isHelpOpen} onClick={context.onShowGuides}>
          {!isBoard && (
            <Button
              data-onboarding="create-application"
              variant="outline"
              size="sm"
              onClick={context.onCreate}
            >
              <PlusIcon />
              新增應徵
            </Button>
          )}
        </HelpButton>
        <Button
          variant="ghost"
          size="icon"
          aria-label="切換主題"
          onClick={() => dispatch(themeToggled())}
        >
          {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
        </Button>
      </header>
      <main id={MAIN_ID} tabIndex={-1} className="min-h-0 flex-1 overflow-y-auto outline-none">
        <Outlet context={context} />
      </main>
      <ApplicationDetailPanel />
      <CreateApplication open={isCreating} onClose={() => setIsCreating(false)} />
      <Onboarding isDialogOpen={isHelpOpen} onDialogClose={() => setIsHelpOpen(false)} />
      <Toaster theme={theme} position="bottom-center" />
    </div>
  )
}
