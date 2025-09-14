import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Box } from '@mui/material';
import { useAuth } from './contexts/AuthContext';
import Navbar from './components/Navbar';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import SymptomCheckerPage from './pages/SymptomCheckerPage';
import EnhancedSymptomChecker from './pages/EnhancedSymptomChecker';
import HealthRecordsPage from './pages/HealthRecordsPage';
import PreventiveHealthPage from './pages/PreventiveHealthPage';
import ProfilePage from './pages/ProfilePage';
import ConsultationsPage from './pages/ConsultationsPage';
import ProviderDashboard from './pages/ProviderDashboard';
import LoadingScreen from './components/LoadingScreen';

// Protected Route Component
const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();
  
  if (loading) {
    return <LoadingScreen />;
  }
  
  return user ? children : <Navigate to="/login" />;
};

// Public Route Component (redirect to dashboard if already logged in)
const PublicRoute = ({ children }) => {
  const { user, loading } = useAuth();
  
  if (loading) {
    return <LoadingScreen />;
  }
  
  return !user ? children : <Navigate to="/dashboard" />;
};

function App() {
  const { loading } = useAuth();

  if (loading) {
    return <LoadingScreen />;
  }

  return (
    <Box className="app-container">
      <Navbar />
      <Box className="main-content">
        <Routes>
          {/* Public Routes - redirect to dashboard if authenticated */}
          <Route 
            path="/" 
            element={
              <PublicRoute>
                <HomePage />
              </PublicRoute>
            } 
          />
          <Route 
            path="/login" 
            element={
              <PublicRoute>
                <LoginPage />
              </PublicRoute>
            } 
          />
          <Route 
            path="/register" 
            element={
              <PublicRoute>
                <RegisterPage />
              </PublicRoute>
            } 
          />

          {/* Protected Routes */}
          <Route 
            path="/dashboard" 
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/symptom-checker" 
            element={
              <ProtectedRoute>
                <SymptomCheckerPage />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/enhanced-symptom-checker" 
            element={
              <ProtectedRoute>
                <EnhancedSymptomChecker />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/health-records" 
            element={
              <ProtectedRoute>
                <HealthRecordsPage />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/preventive-health" 
            element={
              <ProtectedRoute>
                <PreventiveHealthPage />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/profile" 
            element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/consultations" 
            element={
              <ProtectedRoute>
                <ConsultationsPage />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/provider-dashboard" 
            element={
              <ProtectedRoute>
                <ProviderDashboard />
              </ProtectedRoute>
            } 
          />

          {/* Catch all route */}
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </Box>
    </Box>
  );
}

export default App;
