// src/routes/PrivateRoute.jsx
import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useUser } from "../contexts/UserContext";

export default function PrivateRoute({ children, role }) {
  const { user, loading } = useUser();
  const location = useLocation();

  if (loading) {
    return <p>Loading session...</p>; // Prevent flicker
  }

  // 🚨 If user not logged in OR unauthorized domain → go to login
  const email = user?.email || "";
  const isKongu = email.endsWith("@kongu.edu") || email.endsWith(".kongu.edu");
  if (!user || !isKongu) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // 🚨 If route requires a role and user doesn't match → redirect
  if (role && user.role !== role) {
    return user.role === "admin" ? (
      <Navigate to="/admin-dashboard" replace />
    ) : (
      <Navigate to="/home" replace />
    );
  }

  // ✅ User is authorized
  return children;
}
