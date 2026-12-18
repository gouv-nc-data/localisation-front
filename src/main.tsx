import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import 'bootstrap/dist/css/bootstrap.min.css';
import './index.css'
import App from './App.tsx'
import { WindowProvider } from './contexts/WindowContext.tsx'
import { ToastProvider } from './contexts/ToastContext.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
     <HashRouter>
      <WindowProvider>
        <ToastProvider>
          <App />
        </ToastProvider>
      </WindowProvider>
     </HashRouter>
  </StrictMode>,
)
