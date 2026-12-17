"use client";
import { createAuthClient } from "better-auth/react";

/**
 * Customer-domain client only (basePath /api/auth, cookie prefix "mediaplug").
 * No admin plugin: the customer Better Auth instance has no admin plugin,
 * no role field and no admin endpoints — administrators authenticate through
 * the completely separate client in lib/auth/admin-auth-client.ts.
 */
export const authClient = createAuthClient();
export const { signIn, signUp, signOut, useSession, getSession } = authClient;
