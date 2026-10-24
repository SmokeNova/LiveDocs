import type { Metadata } from "next";

import { MaintenanceScreen } from "@/modules/maintenance/components/maintenance-screen";

export const metadata: Metadata = {
  title: "Back soon",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <MaintenanceScreen />;
}
