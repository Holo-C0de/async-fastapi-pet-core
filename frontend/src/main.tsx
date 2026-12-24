import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';
import './themes/theme-dark.css';
import './themes/theme-light.css';
ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(<React.StrictMode><App /></React.StrictMode>);