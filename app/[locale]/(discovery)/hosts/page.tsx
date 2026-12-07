import { setRequestLocale } from "next-intl/server";
import { HostsDirectory } from "@/components/hosts/hosts-directory";
import { getSession } from "@/lib/auth/session";
import { getHostDirectory, type HostKind } from "@/lib/queries/hosts";
import { generatePageMetadata } from "@/lib/seo/metadata";

type Props = {
  params: Promise<{ locale: "en" | "ro" }>;
  searchParams: Promise<{ type?: string }>;
};

function parseKind(value: string | undefined): HostKind | "all" {
  if (value === "venue" || value === "organizer") return value;
  return "all";
}

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  return generatePageMetadata(
    "Hosts",
    "Venues and organizers in Bucharest with a public Firefly profile.",
    locale,
    "/hosts"
  );
}

export default async function HostsPage({ params, searchParams }: Props) {
  const { locale } = await params;
  const { type } = await searchParams;
  setRequestLocale(locale);
  const session = await getSession();
  const kind = parseKind(type);
  const hosts = await getHostDirectory(locale, kind, session.userId);

  return <HostsDirectory hosts={hosts} kind={kind} />;
}
