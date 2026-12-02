import { supabase } from "./supabase";

export type AuthRole = "docente" | "estudiante";

export type AuthUser = {
  idUsuario: number;
  nombreCompleto: string;
  nombreUsuario: string;
};

export type SignInResult = {
  user: AuthUser;
  role: AuthRole;
} | null;

type UsuarioRow = {
  id_usuario: number;
  nombre_completo: string;
  nombre_usuario: string;
};

async function resolveRole(idUsuario: number): Promise<AuthRole | null> {
  const { data: docente, error: docenteError } = await supabase
    .from("docente")
    .select("id_docente")
    .eq("id_usuario", idUsuario)
    .maybeSingle();

  if (docenteError) throw docenteError;
  if (docente) return "docente";

  const { data: estudiante, error: estudianteError } = await supabase
    .from("estudiante")
    .select("id_estudiante")
    .eq("id_usuario", idUsuario)
    .maybeSingle();

  if (estudianteError) throw estudianteError;
  if (estudiante) return "estudiante";

  return null;
}

function toAuthUser(row: UsuarioRow): AuthUser {
  return {
    idUsuario: row.id_usuario,
    nombreCompleto: row.nombre_completo,
    nombreUsuario: row.nombre_usuario,
  };
}

async function getUsuarioByAuthUid(authUid: string): Promise<UsuarioRow | null> {
  const { data, error } = await supabase
    .from("usuario")
    .select("id_usuario, nombre_completo, nombre_usuario")
    .eq("auth_uid", authUid)
    .maybeSingle();

  if (error) throw error;
  return (data as UsuarioRow | null) ?? null;
}

async function getUsuarioByUsername(username: string): Promise<UsuarioRow | null> {
  const { data, error } = await supabase
    .from("usuario")
    .select("id_usuario, nombre_completo, nombre_usuario")
    .eq("nombre_usuario", username)
    .maybeSingle();

  if (error) throw error;
  return (data as UsuarioRow | null) ?? null;
}

/**
 * Resolves the app user+role from the current Supabase Auth session.
 * Used on mount/session refresh to restore the app session.
 */
export async function getCurrentSessionResult(): Promise<SignInResult> {
  const {
    data: { session },
    error,
  } = await supabase.auth.getSession();

  if (error) throw error;
  if (!session?.user) return null;

  const byUid = await getUsuarioByAuthUid(session.user.id);
  const metadataUsername =
    typeof session.user.user_metadata?.nombre_usuario === "string"
      ? session.user.user_metadata.nombre_usuario
      : null;
  const usuario =
    byUid ??
    (metadataUsername ? await getUsuarioByUsername(metadataUsername) : null);

  if (!usuario) return null;

  const role = await resolveRole(usuario.id_usuario);
  if (!role) return null;

  return { user: toAuthUser(usuario), role };
}

/**
 * Authenticates with Supabase Auth using username + password.
 * The username is translated to email via RPC (same pattern as PROYECTO-INGLES).
 */
export async function signInWithCredentials(
  username: string,
  password: string,
): Promise<SignInResult> {
  const { data: email, error: lookupError } = await supabase.rpc(
    "get_email_by_username",
    { p_username: username },
  );

  if (lookupError) throw lookupError;
  if (!email || typeof email !== "string") return null;

  const { data, error: signInError } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (signInError) return null;
  if (!data.user) return null;

  const usuario =
    (await getUsuarioByAuthUid(data.user.id)) ??
    (await getUsuarioByUsername(username));

  if (!usuario) return null;

  const role = await resolveRole(usuario.id_usuario);
  if (!role) return null;

  return { user: toAuthUser(usuario), role };
}

export async function signOut(): Promise<void> {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}
