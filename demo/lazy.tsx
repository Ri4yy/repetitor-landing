import React, { lazy, Suspense } from 'react'

export default function dynamic(loader, { loading: Fallback = () => null }) {
  const Component = lazy(() => loader().then(component => ({ default: component })))
  return function LazyComponent(props) {
    return <Suspense fallback={<Fallback/>}><Component {...props}/></Suspense>
  }
}
