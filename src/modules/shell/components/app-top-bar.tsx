"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { BrandMark } from "@/common-components/brand/brand-mark";
import { cn } from "@/lib/utils";

import { AccountMenu } from "./account-menu";
import { GlobalSearchTrigger } from "./global-search-trigger";
import { InboxMenu } from "./inbox-menu";

const NAV_ITEMS = [
  { href: "/articles", label: "Articles" },
  { href: "/settings", label: "Settings" },
] as const;

/**
 * The workspace top bar: brand, primary nav, global search, inbox, account.
 * The editor has its own chrome (`EditorTopBar`) because it trades navigation
 * for document context.
 */
function AppTopBar() {
  const pathname = usePathname();

  return (
    <header
      className={cn(
        "bg-carbon bg-surface-wash border-graphite sticky top-0 z-20 flex h-(--topbar-height) items-center",
        "justify-between gap-2 border-b px-3 sm:gap-4 sm:px-4",
      )}
    >
      <div className="flex min-w-0 items-center gap-2 sm:gap-5">
        <Link href="/articles" className="rounded-md" aria-label="LiveDocs home">
          <BrandMark withWordmark />
        </Link>

        <nav aria-label="Primary" className="flex items-center gap-1">
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "text-caption rounded-lg px-2.5 py-1.5 font-medium",
                  "transition-[color,background,box-shadow] duration-(--duration-fast)",
                  item.href === "/settings" && "hidden sm:inline-flex",
                  active
                    ? "text-signal-tint from-signal/12 to-signal/5 shadow-selected bg-linear-to-b"
                    : "text-fog hover:text-mist hover:bg-white/5",
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="flex min-w-0 flex-1 items-center justify-end gap-1.5 sm:gap-2.5">
        <GlobalSearchTrigger />
        <InboxMenu />
        <AccountMenu />
      </div>
    </header>
  );
}

export { AppTopBar };
