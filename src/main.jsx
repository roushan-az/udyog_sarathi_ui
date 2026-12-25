import React from 'react'
import ReactDOM from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import App from './App.jsx'
import { AppProvider } from './context/AppContext.jsx'
import ErrorBoundary from './components/common/ErrorBoundary.jsx'
import { getToken } from './api/client.js'
import './index.css'

// Strip any old hash or path from the browser address bar so URL stays clean
if (window.location.hash || window.location.pathname !== '/') {
  window.history.replaceState(null, '', '/')
}

// Returning devices with a saved session token go directly to Dashboard
const initialRoute = getToken() ? '/dashboard' : '/'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <MemoryRouter initialEntries={[initialRoute]}>
        <AppProvider>
          <App />
        </AppProvider>
      </MemoryRouter>
    </ErrorBoundary>
  </React.StrictMode>,
)