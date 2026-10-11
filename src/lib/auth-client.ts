"use client";

import { createAuthClient } from "better-auth/react";
import { emailOTPClient } from "better-auth/client/plugins";

// Same-origin API and cookies work on localhost and the configured Vercel domain.
export const authClient = createAuthClient({ plugins: [emailOTPClient()] });
