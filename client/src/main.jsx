import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import Login from './Login.jsx'     // line 4, was: import App from './App.jsx'
//import App from './App.jsx'
// was <App /> instead of <Login />
createRoot(document.getElementById('root')).render(
  <StrictMode>
      <Login />
  </StrictMode>,
)
