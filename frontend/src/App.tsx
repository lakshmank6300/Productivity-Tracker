import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ProtectedLayout } from './layouts/ProtectedLayout';
import { AnalysisPage } from './pages/AnalysisPage';
import { CalendarPage } from './pages/CalendarPage';
import { DietPage } from './pages/DietPage';
import { FitnessPage } from './pages/FitnessPage';
import { GroceriesPage } from './pages/GroceriesPage';
import { LoginPage } from './pages/LoginPage';
import { MoneyPage } from './pages/MoneyPage';
import { NotebookPage } from './pages/NotebookPage';
import { RegisterPage } from './pages/RegisterPage';
import { RulesPage } from './pages/RulesPage';
import { SelfCarePage } from './pages/SelfCarePage';
import { TodayPage } from './pages/TodayPage';
import { WorkPage } from './pages/WorkPage';

const PublicOnlyRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, isLoading } = useAuth();
  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg-app)] text-sm text-[var(--text-secondary)]">
        Checking session...
      </div>
    );
  }
  if (isAuthenticated) {
    return <Navigate to="/today" replace />;
  }
  return <>{children}</>;
};

export const App: React.FC = () => {
  return (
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

            <Route path="*" element={<Navigate to="/today" replace />} />
          </Routes>
        </BrowserRouter>
      </AppProvider>
    </AuthProvider>
  );
};

export default App;
