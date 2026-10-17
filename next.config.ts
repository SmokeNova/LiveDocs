import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  agentRules: false,
  // Yjs must be a single module instance per process; bundled copies break its type checks.
  // y-prosemirror stays bundled so it shares the bundled prosemirror-model with Tiptap.
  serverExternalPackages: ["@node-rs/argon2", "cloudinary", "pg", "yjs"],
  allowedDevOrigins: ["127.0.0.1"],
  async headers() {
    return ["/verify-email", "/forgot-password", "/reset-password"].map((source) => ({
      source,
      headers: [
        { key: "Referrer-Policy", value: "no-referrer" },
        { key: "X-Robots-Tag", value: "noindex, nofollow" },
      ],
    }));
  },
};

export default nextConfig;
