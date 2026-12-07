"use client";

import Image from "next/image";
import { MapPin } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { HostSaveButton } from "@/components/hosts/host-save-button";
import { formatGenreLabel } from "@/lib/constants/genres";
import { landingImages } from "@/lib/landing/images";
import type { HostCard as HostCardData } from "@/lib/queries/hosts";

type Props = {
  host: HostCardData;
};

export function HostCard({ host }: Props) {
  const t = useTranslations("hosts");
  const tGenres = useTranslations("genres");
  const image = host.coverImageUrl ?? landingImages.editorialCrowd;

  return (
    <article className="group relative overflow-hidden rounded-3xl border border-firefly/10 bg-card transition-all hover:border-firefly/30 hover:firefly-glow">
      <Link href={`/hosts/${host.slug}`} className="block">
        <div className="relative aspect-square overflow-hidden">
          <Image
            src={image}
            alt={host.name}
            fill
            sizes="(max-width: 768px) 100vw, 33vw"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-background/85 via-background/10 to-transparent" />
          <span className="absolute left-4 top-4 rounded-full bg-firefly/15 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider-2 text-firefly">
            {host.kind === "venue" ? t("venue") : t("organizer")}
          </span>
        </div>
        <div className="space-y-2 p-5">
          <h2 className="font-heading text-xl font-semibold">{host.name}</h2>
          {host.kind === "venue" && host.address ? (
            <p className="flex items-center gap-1.5 text-sm text-foreground/60">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-firefly" />
              <span className="line-clamp-1">{host.address}</span>
            </p>
          ) : null}
          {host.genres.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {host.genres.map((genre) => (
                <span
                  key={genre}
                  className="rounded-full border border-firefly/20 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-foreground/70"
                >
                  {formatGenreLabel(genre, tGenres)}
                </span>
              ))}
            </div>
          ) : null}
          {host.upcomingCount > 0 ? (
            <p className="font-mono text-[10px] uppercase tracking-wider-2 text-firefly">
              {t("upcoming", { count: host.upcomingCount })}
            </p>
          ) : null}
        </div>
      </Link>
      <div className="absolute right-4 top-4">
        <HostSaveButton hostId={host.id} initialSaved={host.saved} />
      </div>
    </article>
  );
}
