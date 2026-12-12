import React from 'react';
import { Provider } from 'react-redux';
import { store } from './store/store';
import { createRoot } from 'react-dom/client';
import { pages } from './mode';
import { BrowserRouter, HashRouter } from 'react-router-dom';
import { App } from './App';
import 'bootstrap/dist/css/bootstrap.min.css';
import './style.css';
import './responsive.css';

const Router = pages ? HashRouter : BrowserRouter;
const root = document.getElementById('root')!;

createRoot(root).render(
  <React.StrictMode>
    <Provider store={store}>
      <Router>
        <App />
      </Router>
    </Provider>
  </React.StrictMode>,
);
