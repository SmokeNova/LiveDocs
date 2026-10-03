"use client";

import { createAuthClient } from "better-auth/react";

// Same-origin API and cookies work on localhost and the configured Vercel domain.
export const authClient = createAuthClient();
