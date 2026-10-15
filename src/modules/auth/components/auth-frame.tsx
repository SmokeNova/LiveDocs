import type { ReactNode } from "react";
import { BrandMark } from "@/common-components/brand/brand-mark";

/** Every account page: centred logo, heading and one narrow column. */
export function AuthFrame({
  title,
  description,
  notice,
  children,
}: {
  title: string;
  description: ReactNode;
  notice?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="w-full max-w-sm" aria-labelledby="auth-title">
      <div className="text-center">
        <BrandMark size="auth" className="mb-5 justify-center" />
        <h1 id="auth-title" className="text-heading-xl text-paper font-medium text-balance">
          {title}
        </h1>
        <div className="text-body-sm text-fog mt-3 text-pretty">{description}</div>
      </div>
      {notice ? <div className="mt-7">{notice}</div> : null}
      <div className="mt-8">{children}</div>
    </section>
  );
}
