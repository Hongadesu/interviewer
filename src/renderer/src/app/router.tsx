import { createHashRouter, type RouteObject } from 'react-router'
import { RootLayout } from '@/components/root-layout'
import { AboutPage } from '@/pages/about'
import { BoardPage } from '@/pages/board'
import { CalendarPage } from '@/pages/calendar'
import { SettingsPage } from '@/pages/settings'
import { TodayPage } from '@/pages/today'

export const routes: RouteObject[] = [
  {
    path: '/',
    Component: RootLayout,
    children: [
      { index: true, Component: TodayPage },
      { path: 'board', Component: BoardPage },
      { path: 'calendar', Component: CalendarPage },
      { path: 'settings', Component: SettingsPage },
      { path: 'about', Component: AboutPage }
    ]
  }
]

// Production loads over file://, where browser history routing does not work.
export const router = createHashRouter(routes)
