import { Navigate, Route, Routes } from 'react-router-dom';
import { LoginPage } from './features/attendance/pages/LoginPage';
import { ProtectedShell } from './features/attendance/pages/ProtectedShell';
import { useAttendanceApp } from './features/attendance/useAttendanceApp';

function App() {
  const app = useAttendanceApp();

  return (
    <Routes>
      <Route
        path="/login"
        element={
          app.currentUser ? (
            <Navigate to="/app/dashboard" replace />
          ) : (
            <LoginPage
              login={app.login}
              loginError={app.authError}
              onChange={app.setLogin}
              onSubmit={app.authenticate}
              onDemoPick={app.setLogin}
            />
          )
        }
      />
      <Route path="/app" element={<Navigate to="/app/dashboard" replace />} />
      <Route
        path="/app/:section"
        element={app.currentUser ? <ProtectedShell {...app} /> : <Navigate to="/login" replace />}
      />
      <Route path="*" element={<Navigate to={app.currentUser ? '/app/dashboard' : '/login'} replace />} />
    </Routes>
  );
}

export default App;
