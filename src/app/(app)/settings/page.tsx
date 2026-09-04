import type { Metadata } from "next";

import { SettingsPage } from "@/modules/settings/components/settings-page";

export const metadata: Metadata = {
  title: "Settings",
};

export default function Page() {
  return (
    <div className="mx-auto w-full max-w-160">
      <SettingsPage />
    </div>
  );
}
