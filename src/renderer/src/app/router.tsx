import { createHashRouter, Navigate, type RouteObject } from 'react-router'
import { RootLayout } from '@/components/root-layout'
import { AboutPage } from '@/pages/about'
import { BoardPage } from '@/pages/board'
import { CalendarPage } from '@/pages/calendar'

export const routes: RouteObject[] = [
  {
    path: '/',
    Component: RootLayout,
    children: [
      { index: true, element: <Navigate to="/board" replace /> },
      { path: 'board', Component: BoardPage },
      { path: 'calendar', Component: CalendarPage },
      { path: 'about', Component: AboutPage }
    ]
  }
]

// Production loads over file://, where browser history routing does not work.
export const router = createHashRouter(routes)
