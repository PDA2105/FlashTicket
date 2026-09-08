import React from 'react';
import { Routes, Route } from 'react-router-dom';
import { HomePage } from '../features/events/pages/HomePage';
import { LoginPage } from '../features/auth/pages/LoginPage';

export const AppRoutes: React.FC = () => {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="*" element={<HomePage />} />
    </Routes>
  );
};
