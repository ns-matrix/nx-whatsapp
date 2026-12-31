import * as React from "react"
import App from './App'
import { createRoot } from 'react-dom/client'

createRoot(document.getElementById('root')!).render(React.createElement(App))

// Android keyboards can resize the visual viewport independently of the layout.
const viewport = window.visualViewport
if (viewport) {
  function fitViewport() {
    document.documentElement.style.setProperty('--viewport', viewport!.height+'px')
    document.documentElement.style.setProperty('--offset', viewport!.offsetTop+'px')
    const field=document.activeElement
    if(field?.matches('input,textarea,select')) requestAnimationFrame(()=>{
      if(document.activeElement===field)field.scrollIntoView({block:'nearest',inline:'nearest'})
    })
  }
  viewport.addEventListener('resize',fitViewport)
  window.addEventListener('focusin',fitViewport)
  fitViewport()
}
