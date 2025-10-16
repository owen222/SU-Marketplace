// src/auth/authService.ts
import { supabase } from "@/integrations/supabase/client";

export type AuthUser = {
  id: number;
  email: string;
  role: string;
  created_at?: string;
};

export async function signUpUser(params: {
  email: string;
  password: string;
  fullName: string;
  role?: string; // default 'buyer'
}) {
  const { email, password, fullName, role = "buyer" } = params;
  const { data, error } = await supabase
    .rpc("sign_up_user", {
      p_email: email.trim().toLowerCase(),
      p_password: password,
      p_full_name: fullName,
      p_role: role,
    })
    .maybeSingle();

  if (error || !data) throw new Error(error?.message || "Sign-up failed");
  return data as AuthUser; // returns id,email,role,created_at
}

export async function verifyUser(params: { email: string; password: string }) {
  const { email, password } = params;
  const { data, error } = await supabase
    .rpc("verify_user", {
      p_email: email.trim().toLowerCase(),
      p_password: password,
    })
    .maybeSingle();

  if (error || !data) throw new Error("Invalid email or password.");
  return data as AuthUser;
}
