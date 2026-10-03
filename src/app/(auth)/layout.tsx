export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <main
        id="main-content"
        className="flex flex-1 items-center justify-center px-6 py-10 sm:px-10 sm:py-16"
      >
        {children}
      </main>
    </div>
  );
}
