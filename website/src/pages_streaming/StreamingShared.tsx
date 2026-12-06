import type { ReactNode } from "react";
import { stores } from "@/pages_streaming/StreamingData";

export function PageHeading({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) {
  return (
    <header className="streaming-page-heading">
      <h1>{title}</h1>
      {subtitle && <p>{subtitle}</p>}
    </header>
  );
}

export function StoreLinks() {
  return (
    <div className="streaming-actions">
      {stores.map((store) => (
        <a
          key={store.name}
          className="streaming-button"
          href={store.href}
          target="_blank"
          rel="noopener noreferrer"
        >
          <img
            className="size-5 shrink-0 object-contain"
            src={store.logo}
            alt=""
          />
          {store.name}
        </a>
      ))}
    </div>
  );
}

export function InfoCard({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="mx-auto mt-10 max-w-[720px] rounded-lg border border-[var(--color-border)] bg-[var(--color-base-200)] p-7 text-center [&_h2]:m-0 [&_h2]:text-[1.2rem] [&_h2]:font-bold [&_h2]:text-[var(--color-base-content)] [&_p]:mt-[0.65rem] [&_p]:leading-[1.65] [&_p]:text-[var(--color-neutral-content)]">
      <h2>{title}</h2>
      {children}
    </section>
  );
}
