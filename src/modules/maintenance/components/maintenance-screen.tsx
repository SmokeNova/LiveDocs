import { WrenchIcon } from "lucide-react";
import { BrandMark } from "@/common-components/brand/brand-mark";
import { StatusScreen } from "@/common-components/feedback/status-screen";

/** Shown in place of every page while maintenance is on. Needs no database or session. */
export function MaintenanceScreen() {
  return (
    <main className="flex min-h-dvh flex-1 flex-col items-center justify-center px-6 py-16">
      <BrandMark withWordmark />
      <StatusScreen
        icon={WrenchIcon}
        tone="signal"
        title="We’ll be right back"
        description="LiveDocs is down for a little maintenance. Your articles are safe, exactly as you left them."
        announce="status"
        className="flex-none"
        actions={
          <span className="text-caption text-mist inline-flex items-center gap-2.5 rounded-full bg-white/4 px-4 py-2 ring-1 ring-white/8 ring-inset">
            <span aria-hidden="true" className="bg-signal size-2 rounded-full" />
            Maintenance in progress
          </span>
        }
        footnote="This page refreshes on its own when we’re back."
      />
    </main>
  );
}
