import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './store/authStore';
import Layout from './components/Layout';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Terminal from './pages/Terminal';
import Education from './pages/Education';
import Lesson from './pages/Lesson';
import Portfolio from './pages/Portfolio';
import Profile from './pages/Profile';
import Admin from './pages/Admin';
import Practice from './pages/Practice';
import AiCoach from './pages/AiCoach';
import Journal from './pages/Journal';
import Challenges from './pages/Challenges';
import Calendar from './pages/Calendar';

function PrivateRoute({ children }) {
  const token = useAuthStore((s) => s.token);
  if (!token) return <Navigate to="/login" replace />;
  return children;
}

/** Regular user routes — Admin role is redirected to /admin */
function UserRoute({ children }) {
  const { token, user } = useAuthStore();
  if (!token) return <Navigate to="/login" replace />;
  if (user?.role === 'ADMIN') return <Navigate to="/admin" replace />;
  return children;
}

function AdminOnly({ children }) {
  const { token, user } = useAuthStore();
  if (!token) return <Navigate to="/login" replace />;
  if (user?.role !== 'ADMIN' && user?.role !== 'MODERATOR') {
    return <Navigate to="/" replace />;
  }
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      {/* User app */}
      <Route
        path="/"
        element={
          <UserRoute>
            <Layout />
          </UserRoute>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="terminal" element={<Terminal />} />
        <Route path="practice" element={<Practice />} />
        <Route path="education" element={<Education />} />
        <Route path="education/lesson/:id" element={<Lesson />} />
        <Route path="portfolio" element={<Portfolio />} />
        <Route path="profile" element={<Profile />} />
        <Route path="ai-coach" element={<AiCoach />} />
        <Route path="journal" element={<Journal />} />
        <Route path="challenges" element={<Challenges />} />
        <Route path="calendar" element={<Calendar />} />
      </Route>

      {/* Admin panel — separate, no trading UI */}
      <Route
        path="/admin/*"
        element={
          <AdminOnly>
            <Admin />
          </AdminOnly>
        }
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
