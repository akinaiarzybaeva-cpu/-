import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// Шрифт входит в сборку сайта: страница не зависит от доступности Google Fonts
import '@fontsource-variable/manrope';
import './styles/index.css';
import App from './App.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
