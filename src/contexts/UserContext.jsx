// src/contexts/UserContext.jsx
import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import { supabase } from "../utils/supabase";

const UserContext = createContext();

// ✅ Allowed admin emails (kongu domain only)
const ADMIN_EMAILS = ["ariyak.23csd@kongu.edu"];

export function UserProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  // Track whether we've resolved the initial session so we don't double-set loading
  const initialSessionResolved = useRef(false);

  // 🔒 Strict domain check — returns the enriched user or null
  const validateUser = async (currentUser) => {
    const email = currentUser.email || "";
    const isKongu = email.endsWith("@kongu.edu") || email.endsWith(".kongu.edu");
    if (!isKongu) {
      // ❌ invalid domain → force logout
      localStorage.setItem("auth_error", "you are not allowed");
      await supabase.auth.signOut();
      setUser(null);
      return null;
    }

    // ✅ Determine role: exact match = admin, everything else = student
    const role = ADMIN_EMAILS.includes(email) ? "admin" : "student";
    const validUser = { ...currentUser, role };
    setUser(validUser);
    return validUser;
  };

  useEffect(() => {
    // 2. Listen for ALL auth state changes (fires for INITIAL_SESSION, SIGNED_IN, SIGNED_OUT, etc.)
    const { data: listener } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        console.log("🔑 Auth event:", event, session?.user?.email);
        if (session?.user) {
          await validateUser(session.user);
        } else {
          setUser(null);
        }
        // Mark loading done after first event is handled
        setLoading(false);
        initialSessionResolved.current = true;
      }
    );

    return () => {
      listener.subscription.unsubscribe();
    };
  }, []);

  return (
    <UserContext.Provider value={{ user, setUser, loading }}>
      {children}
    </UserContext.Provider>
  );
}

export function useUser() {
  return useContext(UserContext);
}
