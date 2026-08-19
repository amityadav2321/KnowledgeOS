import { useState } from "react";

import Header from "./components/Header";
import Page from "./components/Page";

import LoginPage from "./pages/LoginPage";
import HomePage from "./pages/HomePage";
import DocumentsPage from "./pages/DocumentsPage";
import ChatPage from "./pages/ChatPage";
import RequestsPage from "./pages/RequestsPage";
import DashboardPage from "./pages/DashboardPage";

import { session, can } from "./services/auth";

const routes = {
  "/": ["home", HomePage],
  "/documents": ["documents", DocumentsPage],
  "/chat": ["chat", ChatPage],
  "/requests": ["requests", RequestsPage],
  "/dashboard": ["dashboard", DashboardPage],
};

export default function App() {
  const [user, setUser] = useState(session());

  if (!user) {
    return <LoginPage onLogin={setUser} />;
  }

  const [permission, Screen] =
    routes[location.pathname] || routes["/"];

  return (
    <>
      <Header
        user={user}
        onLogout={() => setUser(null)}
      />

      {can(user, permission) ? (
        <Screen user={user} />
      ) : (
        <Page
          title="Access restricted"
          intro="Your current role does not have permission to use this module."
        >
          <div className="empty">
            Sign in as Manager or Administrator to access the dashboard.
          </div>
        </Page>
      )}
    </>
  );
}