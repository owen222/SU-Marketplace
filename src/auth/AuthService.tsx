// src/auth/authService.ts
import { supabase } from "@/integrations/supabase/client";
import { getMongoDB } from "@/integrations/mongodb/client";
import { User } from "@supabase/supabase-js";

// This will be the user object from Supabase Auth
export type AuthUser = User;

export async function signUpUser(params: {
  email: string;
  password: string;
  fullName: string;
  role?: string;
}) {
  const { email, password, fullName, role = "buyer" } = params;

  // Use Supabase's built-in signUp
  const { data, error } = await supabase.auth.signUp({
    email: email.trim().toLowerCase(),
    password: password,
    options: {
      // This 'data' object is passed to new.raw_user_meta_data
      // which our SQL trigger uses!
      data: {
        full_name: fullName,
        role: role,
      },
    },
  });

  if (error || !data.user) {
    throw new Error(error?.message || "Sign-up failed");
  }
  // This just returns the user object, the session is set by onAuthStateChange
  return data.user;
}

export async function signInUser(params: { email: string; password: string }) {
  const { email, password } = params;

  // Use Supabase's built-in signIn
  const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password: password,
  });

  if (authError || !authData.session) {
    throw new Error("Invalid email or password.");
  }
  // The session is set automatically by onAuthStateChange
  return { user: authData.user, session: authData.session };
}

export async function fetchUserRole(userId) {
  const {data: userData, error: queryError} = await supabase
  .from("user")
  .select("role")
  .eq("id", userId)
  .single();

  if (queryError || !userData) {
    throw new Error("Error fetching user role!");
  }

  return userData ? userData.role : null;
}

export async function signOutUser() {
  const { error } = await supabase.auth.signOut();
  if (error) {
    throw new Error(error.message);
  }
}