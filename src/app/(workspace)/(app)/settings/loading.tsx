import { SettingsPage } from "@/modules/settings/components/settings-page";

export default function Loading() {
  return (
    <div className="mx-auto w-full max-w-250">
      <SettingsPage loading />
    </div>
  );
}
