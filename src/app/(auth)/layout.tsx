import Link from "next/link";

import { BrandMark } from "@/common-components/brand/brand-mark";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto w-full max-w-(--page-max-width) px-6 py-7 sm:px-10">
        <Link href="/login" aria-label="LiveDocs login" className="inline-flex rounded-md">
          <BrandMark withWordmark />
        </Link>
      </header>
      <main
        id="main-content"
        className="flex flex-1 items-center justify-center px-6 pt-8 pb-20 sm:px-10 sm:pb-28"
      >
        {children}
      </main>
    </div>
  );
}
