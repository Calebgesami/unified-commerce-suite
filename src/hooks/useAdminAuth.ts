import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import type { User } from "@supabase/supabase-js";

export function useAdminAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setUser(session?.user ?? null);
        if (!session?.user) {
          setRole(null);
          setLoading(false);
          return;
        }
        // Defer role fetch to avoid deadlock
        setTimeout(() => {
          fetchRole(session.user.id);
        }, 0);
      }
    );

    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchRole(session.user.id);
      } else {
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const fetchRole = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", userId);

      if (error || !data || data.length === 0) {
        setRole(null);
      } else {
        // Pick highest role
        const roles = data.map((r) => r.role);
        setRole(roles.includes("admin") ? "admin" : roles[0]);
      }
    } catch {
      setRole(null);
    } finally {
      setLoading(false);
    }
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    navigate("/admin");
  };

  const isAdmin = role === "admin";
  const isEditor = role === "editor";
  const hasAccess = isAdmin || isEditor;

  return { user, role, loading, signOut, isAdmin, isEditor, hasAccess };
}
