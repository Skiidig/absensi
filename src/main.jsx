import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './app/App.jsx';
import LoginPage from './features/auth/LoginPage.jsx';
import './styles/tokens.css';
import './styles/global.css';

const isLoginRoute =
  /(^|\/)login\/?$/.test(window.location.pathname) ||
  ['#/login', '#login'].includes(window.location.hash);

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {isLoginRoute ? <LoginPage /> : <App />}
  </StrictMode>
);
