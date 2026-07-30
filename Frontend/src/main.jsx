import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import "./style.scss"


//Strict mode doesn't appear on webpage.It is invisible and its only job is to  help developers find mistakes.
createRoot(document.getElementById('root')).render(
  <StrictMode>  
    <App />
  </StrictMode>,
)

