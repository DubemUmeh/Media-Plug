"use client";
import { createAuthClient } from "better-auth/react";

/** Client for the separate ADMIN Better Auth instance (own tables + cookies). */
export const adminAuthClient = createAuthClient({
  basePath: "/api/admin-auth",
});
export const { signIn: adminSignIn, signOut: adminSignOut, useSession: useAdminSession } =
  adminAuthClient;
