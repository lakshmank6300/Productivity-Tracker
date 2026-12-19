import React, { useEffect } from 'react';
import { MotionConfig } from 'framer-motion';
import { Loader2 } from 'lucide-react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { ProtectedLayout } from './layouts/ProtectedLayout';
import { startHealthCheck } from './services/healthCheck';
import { AnalysisPage } from './pages/AnalysisPage';
import { CalendarPage } from './pages/CalendarPage';
import { DietPage } from './pages/DietPage';
import { FitnessPage } from './pages/FitnessPage';
import { GroceriesPage } from './pages/GroceriesPage';
import { LoginPage } from './pages/LoginPage';
import { MoneyPage } from './pages/MoneyPage';
import { NotebookPage } from './pages/NotebookPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { RegisterPage } from './pages/RegisterPage';
import { RulesPage } from './pages/RulesPage';
import { SelfCarePage } from './pages/SelfCarePage';
import { TodayPage } from './pages/TodayPage';
import { WorkPage } from './pages/WorkPage';

const PublicOnlyRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, isLoading, isServerWaking } = useAuth();
  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg-app)] px-4 text-sm text-[var(--text-secondary)]">
        <div className="inline-flex items-center gap-2.5 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-6 py-4 font-medium shadow-xs">
          <Loader2 size={16} className="animate-spin" />
          {isServerWaking
            ? 'Server is waking up. Please wait...'
            : 'Checking session...'}
        </div>
      </div>
    );
  }
  if (isAuthenticated) {
    return <Navigate to="/today" replace />;
  }
  return <>{children}</>;
};

export const App: React.FC = () => {
  // Single shared background health-check ping while app is open and visible
  useEffect(() => startHealthCheck(), []);

  return (
    <MotionConfig reducedMotion="user">
      <ToastProvider>
        <AuthProvider>
          <AppProvider>
            <BrowserRouter>
              <Routes>
                <Route
                  path="/login"
                  element={
                    <PublicOnlyRoute>
                      <LoginPage />
                    </PublicOnlyRoute>
                  }
                />
                <Route
                  path="/register"
                  element={
                    <PublicOnlyRoute>
                      <RegisterPage />
                    </PublicOnlyRoute>
                  }
                />

                <Route element={<ProtectedLayout />}>
                  <Route path="/" element={<Navigate to="/today" replace />} />
                  <Route path="/today" element={<TodayPage />} />
                  <Route path="/work" element={<WorkPage />} />
                  <Route path="/calendar" element={<CalendarPage />} />
                  <Route path="/groceries" element={<GroceriesPage />} />
                  <Route path="/diet" element={<DietPage />} />
                  <Route path="/self-care" element={<SelfCarePage />} />
                  <Route path="/fitness" element={<FitnessPage />} />
                  <Route path="/notebook" element={<NotebookPage />} />
                  <Route path="/money" element={<MoneyPage />} />
                  <Route path="/rules" element={<RulesPage />} />
                  <Route path="/analysis" element={<AnalysisPage />} />
                </Route>

                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </BrowserRouter>
          </AppProvider>
        </AuthProvider>
      </ToastProvider>
    </MotionConfig>
  );
};

export default App;
