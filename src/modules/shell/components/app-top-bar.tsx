"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { BrandMark } from "@/common-components/brand/brand-mark";
import { cn } from "@/lib/utils";

import { AccountMenu } from "./account-menu";
import { GlobalSearchTrigger } from "./global-search-trigger";
import { NotificationInbox } from "@/modules/notifications/components/notification-inbox";
import { useHeaderSlotFilled, useHeaderSlotRef } from "../state/header-slots";

const NAV_ITEMS = [
  { href: "/articles", label: "Articles" },
  { href: "/settings", label: "Settings" },
] as const;

/**
 * Shared application navigation. Screens can portal a centred identity (the editor's article
 * title) and their own actions into it; the header then gives that content the room.
 */
function AppTopBar() {
  const pathname = usePathname();
  const centerRef = useHeaderSlotRef("center");
  const actionsRef = useHeaderSlotRef("actions");
  const focused = useHeaderSlotFilled("center");

  return (
    <header className="bg-carbon bg-header-sheen border-graphite shadow-header sticky top-0 z-20 border-b">
      <div
        className={cn(
          "grid h-(--workspace-topbar-height) w-full items-center gap-2 px-5 sm:gap-4 sm:px-6",
          focused
            ? "grid-cols-[auto_minmax(0,1fr)_auto] xl:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]"
            : "grid-cols-[auto_minmax(0,1fr)]",
        )}
      >
        <div className="flex min-w-0 items-center gap-2 sm:gap-5">
          <Link href="/articles" className="rounded-md" aria-label="LiveDocs home">
            <BrandMark
              withWordmark
              className={cn(focused ? "max-lg:[&>span]:hidden" : "max-sm:[&>span]:hidden")}
            />
          </Link>

          <nav
            aria-label="Primary"
            className={cn("flex items-center gap-1", focused && "max-lg:hidden")}
          >
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "text-ui inline-flex h-10 items-center rounded-lg px-3 font-medium",
                    "transition-[color,background,box-shadow] duration-(--duration-fast)",
                    item.href === "/settings" &&
                      (focused ? "hidden 2xl:inline-flex" : "hidden sm:inline-flex"),
                    active
                      ? "text-signal-tint bg-white/5"
                      : "text-fog hover:text-mist hover:bg-white/5",
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
        <div
          ref={centerRef}
          className={cn(
            "flex min-w-0 items-center max-md:justify-start md:justify-center",
            !focused && "hidden",
          )}
        />
        <div className="flex min-w-0 flex-1 items-center justify-end gap-1.5 sm:gap-2.5">
          <div ref={actionsRef} className="contents" />
          {focused ? (
            <span aria-hidden="true" className="bg-graphite mx-1 hidden h-6 w-px md:block" />
          ) : null}
          <GlobalSearchTrigger compact={focused} />
          <NotificationInbox />
          <AccountMenu />
        </div>
      </div>
    </header>
  );
}

export { AppTopBar };
