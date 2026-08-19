import { useState } from "react";

import {
  Navigate,
  Route,
  Routes,
} from "react-router-dom";

import Header from "./components/Header";

import LoginPage from "./pages/LoginPage";
import HomePage from "./pages/HomePage";
import DocumentsPage from "./pages/DocumentsPage";
import ChatPage from "./pages/ChatPage";
import RequestsPage from "./pages/RequestsPage";
import DashboardPage from "./pages/DashboardPage";

import { session, can } from "./services/auth";

function ProtectedRoute({
  user,
  permission,
  children,
}) {
  if (!can(user, permission)) {
    return <Navigate to="/" replace />;
  }

  return children;
}

export default function App() {
  const [user, setUser] = useState(session());

  if (!user) {
    return <LoginPage onLogin={setUser} />;
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Header
        user={user}
        onLogout={() => setUser(null)}
      />

      <Routes>
        <Route
          path="/"
          element={<HomePage user={user} />}
        />

        <Route
          path="/documents"
          element={
            <ProtectedRoute
              user={user}
              permission="documents"
            >
              <DocumentsPage user={user} />
            </ProtectedRoute>
          }
        />

        <Route
          path="/chat"
          element={
            <ProtectedRoute
              user={user}
              permission="chat"
            >
              <ChatPage user={user} />
            </ProtectedRoute>
          }
        />

        <Route
          path="/requests"
          element={
            <ProtectedRoute
              user={user}
              permission="requests"
            >
              <RequestsPage user={user} />
            </ProtectedRoute>
          }
        />

        <Route
          path="/dashboard"
          element={
            <ProtectedRoute
              user={user}
              permission="dashboard"
            >
              <DashboardPage user={user} />
            </ProtectedRoute>
          }
        />

        <Route
          path="*"
          element={<Navigate to="/" replace />}
        />
      </Routes>
    </div>
  );
}