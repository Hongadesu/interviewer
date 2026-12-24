import { createHashRouter } from 'react-router'
import { RootLayout } from '@/components/root-layout'
import { AboutPage } from '@/pages/about'

// Production loads over file://, where browser history routing does not work.
export const router = createHashRouter([
  {
    path: '/',
    Component: RootLayout,
    children: [{ index: true, Component: AboutPage }]
  }
])
