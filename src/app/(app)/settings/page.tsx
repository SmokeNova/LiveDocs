import type { Metadata } from "next";

import { SettingsPage } from "@/modules/settings/components/settings-page";
import { requireSession } from "@/server/auth/session";

export const metadata: Metadata = {
  title: "Settings",
};

export default async function Page() {
  await requireSession("/settings");
  return (
    <div className="mx-auto w-full max-w-250">
      <SettingsPage />
    </div>
  );
}
