import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

import CommitPage from './pages/CommitPage.jsx';
import './styles/tokens.css';
import './styles/app.css';

const EXAMPLE_PATH =
  '/repositories/golemfactory/clay/commit/a1bf367b3af680b1182cc52bb77ba095764a11f9';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter
      future={{ v7_relativeSplatPath: true, v7_startTransition: true }}
    >
      <Routes>
        <Route
          path="/repositories/:owner/:repository/commit/:commitSHA"
          element={<CommitPage />}
        />
        {/* Convenience redirect so the root URL lands on the example commit. */}
        <Route path="*" element={<Navigate to={EXAMPLE_PATH} replace />} />
      </Routes>
    </BrowserRouter>
  </React.StrictMode>,
);
