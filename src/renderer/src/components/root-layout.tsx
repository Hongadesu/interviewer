import { useEffect } from 'react'
import { MoonIcon, SunIcon } from 'lucide-react'
import { NavLink, Outlet } from 'react-router'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { selectTheme, themeToggled } from '@/app/theme-slice'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const links = [
  { to: '/', label: '筆記' },
  { to: '/about', label: '關於' }
]

export function RootLayout(): React.JSX.Element {
  const theme = useAppSelector(selectTheme)
  const dispatch = useAppDispatch()

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
  }, [theme])

  return (
    <div className="flex min-h-screen flex-col">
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
        <Button
          variant="ghost"
          size="icon"
          aria-label="切換主題"
          onClick={() => dispatch(themeToggled())}
        >
          {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
        </Button>
      </header>
      <main className="mx-auto w-full max-w-2xl flex-1 p-6">
        <Outlet />
      </main>
    </div>
  )
}
