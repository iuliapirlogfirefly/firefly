import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { BottomNav } from "@/components/BottomNav";
import { HostCard } from "@/components/hosts/host-card";
import { Nav } from "@/components/Nav";
import type { HostCard as HostCardData, HostKind } from "@/lib/queries/hosts";

type Props = {
  hosts: HostCardData[];
  kind: HostKind | "all";
};

const FILTERS = [
  { id: "all", href: "/hosts", key: "filterAll" },
  { id: "venue", href: "/hosts?type=venue", key: "filterVenues" },
  { id: "organizer", href: "/hosts?type=organizer", key: "filterOrganizers" },
] as const;

export async function HostsDirectory({ hosts, kind }: Props) {
  const t = await getTranslations("hosts");

  return (
    <main data-route="hosts" className="relative min-h-screen pb-24 md:pb-16">
      <Nav />
      <section className="mx-auto max-w-7xl px-6 pt-32">
        <div className="mb-3 font-mono text-xs uppercase tracking-wider-2 text-firefly">
          {t("eyebrow")}
        </div>
        <h1 className="max-w-3xl text-balance font-heading text-5xl font-bold leading-[0.95] md:text-7xl">
          {t("title")}
        </h1>
        <p className="mt-4 max-w-2xl text-foreground/65">{t("subtitle")}</p>

        <div className="mt-8 flex flex-wrap gap-2">
          {FILTERS.map((filter) => {
            const active = filter.id === kind;
            return (
              <Link
                key={filter.id}
                href={filter.href}
                className={`rounded-full border px-4 py-2 text-sm transition-colors ${
                  active
                    ? "border-firefly bg-firefly/15 text-firefly"
                    : "border-firefly/25 text-foreground/70 hover:border-firefly/60 hover:text-firefly"
                }`}
              >
                {t(filter.key)}
              </Link>
            );
          })}
        </div>

        {hosts.length === 0 ? (
          <p className="mt-16 text-center text-foreground/55">{t("empty")}</p>
        ) : (
          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {hosts.map((host) => (
              <HostCard key={host.id} host={host} />
            ))}
          </div>
        )}
      </section>
      <BottomNav />
    </main>
  );
}
