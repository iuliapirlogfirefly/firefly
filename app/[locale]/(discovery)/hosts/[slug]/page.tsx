import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { HostProfileView } from "@/components/hosts/host-profile-view";
import { trackView } from "@/lib/actions/analytics";
import { getSession } from "@/lib/auth/session";
import { getHostBySlug } from "@/lib/queries/hosts";
import { generatePageMetadata } from "@/lib/seo/metadata";

type Props = {
  params: Promise<{ locale: "en" | "ro"; slug: string }>;
};

export async function generateMetadata({ params }: Props) {
  const { locale, slug } = await params;
  const host = await getHostBySlug(slug, locale);
  if (!host) return { title: "Host not found" };
  return generatePageMetadata(
    host.name,
    host.about || `${host.name} on Firefly Hosts.`,
    locale,
    `/hosts/${slug}`,
    { image: host.coverImageUrl }
  );
}

export default async function HostProfilePage({ params }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const session = await getSession();
  const host = await getHostBySlug(slug, locale, session.userId);
  if (!host) notFound();

  await trackView("host", host.id);

  return <HostProfileView host={host} />;
}
