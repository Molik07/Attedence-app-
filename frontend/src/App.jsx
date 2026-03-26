import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';
import ProfessorDashboard from './pages/professor/Dashboard';
import QRDisplay from './pages/professor/QRDisplay';
import AttendanceSheet from './pages/professor/AttendanceSheet';
import StudentHome from './pages/student/Home';
import Scanner from './pages/student/Scanner';
import Stats from './pages/student/Stats';

function RootRedirect() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-dk-bg">
        <div className="w-6 h-6 border-2 border-dk-border border-t-apple-blue rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={user.role === 'professor' ? '/professor' : '/student'} replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<RootRedirect />} />
          <Route path="/login" element={<Login />} />

          {/* Professor routes */}
          <Route
            path="/professor"
            element={
              <ProtectedRoute role="professor">
                <ProfessorDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/professor/qr"
            element={
              <ProtectedRoute role="professor">
                <QRDisplay />
              </ProtectedRoute>
            }
          />
          <Route
            path="/professor/attendance/:sessionId"
            element={
              <ProtectedRoute role="professor">
                <AttendanceSheet />
              </ProtectedRoute>
            }
          />

          {/* Student routes */}
          <Route
            path="/student"
            element={
              <ProtectedRoute role="student">
                <StudentHome />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/scan"
            element={
              <ProtectedRoute role="student">
                <Scanner />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/stats"
            element={
              <ProtectedRoute role="student">
                <Stats />
              </ProtectedRoute>
            }
          />

          {/* Catch all */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
