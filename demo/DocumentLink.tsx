import React from 'react'
export default function DocumentLink({href, ...props}) {
  return <a {...props} href={'https://repetitor.vixio.online'+href} rel="noreferrer" target="_blank"/>
}
