import { useState } from "react";
import { Navigate, Route, Routes, useNavigate } from "react-router-dom";
import Header from "./components/Header";
import LoginPage from "./pages/LoginPage";
import SignupPage from "./pages/SignupPage";
import HomePage from "./pages/HomePage";
import DocumentsPage from "./pages/DocumentsPage";
import ChatPage from "./pages/ChatPage";
import RequestsPage from "./pages/RequestsPage";
import DashboardPage from "./pages/DashboardPage";
import RequestDetailsPage from "./pages/RequestDetailsPage";
import { session, can, signOut } from "./services/auth";

function ProtectedRoute({ user, permission, children }) {
  if (!can(user, permission)) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  const [user, setUser] = useState(session());
  const navigate = useNavigate();

  async function handleLogin(nextUser) {
    setUser(nextUser);
    // Always start a newly authenticated session from the neutral Home page.
    // This prevents the previous user's route from carrying into another login.
    navigate("/", { replace: true });
  }

  function handleLogout() {
    signOut();
    setUser(null);
    navigate("/", { replace: true });
  }

  if (!user) return <Routes><Route path="/signup" element={<SignupPage />} /><Route path="*" element={<LoginPage onLogin={handleLogin} />} /></Routes>;

  return (
    <div className="min-h-screen bg-slate-50">
      <Header user={user} onLogout={handleLogout} />
      <Routes>
        <Route path="/" element={<HomePage user={user} />} />
        <Route path="/documents" element={<ProtectedRoute user={user} permission="documents"><DocumentsPage user={user} /></ProtectedRoute>} />
        <Route path="/chat" element={<ProtectedRoute user={user} permission="chat"><ChatPage user={user} /></ProtectedRoute>} />
        <Route path="/requests" element={<ProtectedRoute user={user} permission="requests"><RequestsPage user={user} /></ProtectedRoute>} />
        <Route path="/requests/:id" element={<ProtectedRoute user={user} permission="requests"><RequestDetailsPage user={user} /></ProtectedRoute>} />
        <Route path="/dashboard" element={<ProtectedRoute user={user} permission="dashboard"><DashboardPage user={user} /></ProtectedRoute>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  );
}
