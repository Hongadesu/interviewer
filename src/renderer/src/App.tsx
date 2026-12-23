import { useState } from 'react'
import { Provider } from 'react-redux'
import { RouterProvider } from 'react-router/dom'
import { router } from '@/app/router'
import { createStore } from '@/app/store'

export default function App(): React.JSX.Element {
  const [store] = useState(() => createStore())

  return (
    <Provider store={store}>
      <RouterProvider router={router} />
    </Provider>
  )
}
