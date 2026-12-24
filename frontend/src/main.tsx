import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';
import './themes/theme-dark.css';
import './themes/theme-light.css';
import './themes/theme-dark-ny.css';
import './themes/theme-light-ny.css';
ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(<React.StrictMode><App /></React.StrictMode>);