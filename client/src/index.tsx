import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';
import './index.css';


const root = ReactDOM.createRoot(
  document.getElementById('root') as HTMLElement
);
if (process.env.NODE_ENV === 'production' && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${process.env.PUBLIC_URL}/service-worker.js`).catch(() => {});
  });
}

root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

