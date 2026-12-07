import Image from "next/image";
import { ArrowLeft, Mail, MapPin, Phone } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { BottomNav } from "@/components/BottomNav";
import { EventCard } from "@/components/EventCard";
import { HostSaveButton } from "@/components/hosts/host-save-button";
import { Nav } from "@/components/Nav";
import { formatEventTypeLabel } from "@/lib/constants/event-types";
import { formatGenreLabel } from "@/lib/constants/genres";
import { landingImages } from "@/lib/landing/images";
import type { HostProfile } from "@/lib/queries/hosts";

type Props = {
  host: HostProfile;
};

export async function HostProfileView({ host }: Props) {
  const t = await getTranslations("hosts");
  const tEvent = await getTranslations("event");
  const tGenres = await getTranslations("genres");
  const tTypes = await getTranslations("eventTypes");
  const image = host.coverImageUrl ?? landingImages.editorialCrowd;
  const links = [
    host.websiteUrl ? { href: host.websiteUrl, label: t("website") } : null,
    host.instagramUrl ? { href: host.instagramUrl, label: t("instagram") } : null,
    host.tiktokUrl ? { href: host.tiktokUrl, label: t("tiktok") } : null,
    host.facebookUrl ? { href: host.facebookUrl, label: t("facebook") } : null,
  ].filter((link): link is { href: string; label: string } => Boolean(link));

  return (
    <main data-route="host-profile" className="relative min-h-screen pb-24 md:pb-16">
      <Nav />
      <section className="relative h-[58vh] min-h-[380px] overflow-hidden">
        <Image
          src={image}
          alt={host.name}
          fill
          priority
          quality={90}
          sizes="100vw"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/35 to-background/20" />
        <div className="relative mx-auto flex h-full max-w-7xl flex-col justify-end px-6 pb-10 pt-24">
          <Link
            href="/hosts"
            className="mb-6 inline-flex w-fit items-center gap-1.5 text-sm text-firefly"
          >
            <ArrowLeft className="h-4 w-4" />
            {t("eyebrow").replace("◦ ", "")}
          </Link>
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <span className="rounded-full bg-firefly/15 px-3 py-1 font-mono text-[10px] uppercase tracking-wider-2 text-firefly">
              {host.kind === "venue" ? t("venue") : t("organizer")}
            </span>
            <HostSaveButton hostId={host.id} initialSaved={host.saved} />
          </div>
          <h1 className="max-w-4xl font-heading text-5xl font-bold leading-[0.95] md:text-7xl">
            {host.name}
          </h1>
        </div>
      </section>

      <section className="mx-auto mt-12 grid max-w-7xl gap-10 px-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-12">
          {host.about ? (
            <div>
              <div className="mb-3 font-mono text-xs uppercase tracking-wider-2 text-firefly">
                ◦ {t("about")}
              </div>
              <p className="max-w-2xl whitespace-pre-wrap text-lg leading-relaxed text-foreground/80">
                {host.about}
              </p>
            </div>
          ) : null}

          {host.specialOffer ? (
            <div className="glass max-w-2xl rounded-3xl p-6">
              <div className="mb-2 font-mono text-xs uppercase tracking-wider-2 text-firefly">
                ◦ {t("offer")}
              </div>
              <p className="whitespace-pre-wrap text-foreground/80">{host.specialOffer}</p>
            </div>
          ) : null}

          {host.upcoming.length > 0 ? (
            <div>
              <div className="mb-6 font-mono text-xs uppercase tracking-wider-2 text-firefly">
                ◦ {t("upcomingTitle")}
              </div>
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                {host.upcoming.map((event) => (
                  <EventCard key={event.id} event={event} />
                ))}
              </div>
            </div>
          ) : null}

          {host.gallery.length > 0 ? (
            <div>
              <div className="mb-6 font-mono text-xs uppercase tracking-wider-2 text-firefly">
                ◦ {t("gallery")}
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {host.gallery.map((url) => (
                  <div
                    key={url}
                    className="relative aspect-square overflow-hidden rounded-2xl"
                  >
                    <Image
                      src={url}
                      alt=""
                      fill
                      quality={90}
                      sizes="(max-width: 640px) 50vw, 33vw"
                      className="object-cover"
                    />
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>

        <aside className="space-y-4">
          {host.kind === "venue" && host.address ? (
            <div className="glass rounded-3xl p-6">
              <div className="mb-2 font-mono text-xs uppercase tracking-wider-2 text-firefly">
                ◦ {t("location")}
              </div>
              <p className="flex items-start gap-1.5 text-sm text-foreground/75">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-firefly" />
                {host.address}
              </p>
              <a
                href={`https://maps.google.com/?q=${encodeURIComponent(host.address)}`}
                target="_blank"
                rel="noreferrer"
                className="mt-4 inline-flex text-sm text-firefly"
              >
                {tEvent("openInMaps")}
              </a>
            </div>
          ) : null}

          {host.genres.length > 0 ? (
            <div className="glass rounded-3xl p-6">
              <div className="mb-3 font-mono text-xs uppercase tracking-wider-2 text-firefly">
                ◦ {t("music")}
              </div>
              <div className="flex flex-wrap gap-2">
                {host.genres.map((genre) => (
                  <span
                    key={genre}
                    className="rounded-full border border-firefly/30 bg-firefly/10 px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-firefly"
                  >
                    {formatGenreLabel(genre, tGenres)}
                  </span>
                ))}
              </div>
            </div>
          ) : null}

          {host.locationTypes.length > 0 ? (
            <div className="glass rounded-3xl p-6">
              <div className="mb-3 font-mono text-xs uppercase tracking-wider-2 text-firefly">
                ◦ {t("place")}
              </div>
              <div className="flex flex-wrap gap-2">
                {host.locationTypes.map((type) => (
                  <span
                    key={type}
                    className="rounded-full border border-firefly/20 px-3 py-1 text-xs text-foreground/75"
                  >
                    {formatEventTypeLabel(type, tTypes)}
                  </span>
                ))}
              </div>
            </div>
          ) : null}

          {links.length > 0 ? (
            <div className="glass rounded-3xl p-6">
              <div className="mb-3 font-mono text-xs uppercase tracking-wider-2 text-firefly">
                ◦ {t("links")}
              </div>
              <ul className="space-y-2 text-sm">
                {links.map((link) => (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      target="_blank"
                      rel="noreferrer"
                      className="text-firefly underline-offset-2 hover:underline"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {host.contactEmail || host.contactPhone ? (
            <div className="glass rounded-3xl p-6">
              <div className="mb-3 font-mono text-xs uppercase tracking-wider-2 text-firefly">
                ◦ {t("contact")}
              </div>
              <ul className="space-y-2 text-sm text-foreground/80">
                {host.contactEmail ? (
                  <li>
                    <a
                      href={`mailto:${host.contactEmail}`}
                      className="inline-flex items-center gap-2 hover:text-firefly"
                    >
                      <Mail className="h-3.5 w-3.5 text-firefly" />
                      {host.contactEmail}
                    </a>
                  </li>
                ) : null}
                {host.contactPhone ? (
                  <li>
                    <a
                      href={`tel:${host.contactPhone}`}
                      className="inline-flex items-center gap-2 hover:text-firefly"
                    >
                      <Phone className="h-3.5 w-3.5 text-firefly" />
                      {host.contactPhone}
                    </a>
                  </li>
                ) : null}
              </ul>
            </div>
          ) : null}
        </aside>
      </section>
      <BottomNav />
    </main>
  );
}
