import { setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { BusinessPublicProfilePage } from "@/components/business/business-public-profile-page";
import { getSession } from "@/lib/auth/session";
import { reconcileCheckoutReturn } from "@/lib/billing/return";
import { getHostProfileDraft } from "@/lib/queries/hosts";
import { shouldUseMockData } from "@/lib/supabase/config";

type Props = {
  params: Promise<{ locale: "en" | "ro" }>;
  searchParams: Promise<{ order?: string; canceled?: string; success?: string }>;
};

export default async function BusinessPublicProfileRoute({
  params,
  searchParams,
}: Props) {
  const { locale } = await params;
  const query = await searchParams;
  setRequestLocale(locale);

  const session = await getSession();
  const businessId = shouldUseMockData() ? null : session.businessAccountId;
  if (!businessId) {
    return (
      <div className="glass mt-8 rounded-2xl p-8 text-center">
        <p className="text-sm text-foreground/60">
          Register and get your business account approved to publish a Hosts profile.
        </p>
        <Link
          href="/business"
          className="mt-4 inline-flex rounded-full bg-firefly px-5 py-2.5 text-sm font-medium text-primary-foreground"
        >
          Go to business dashboard
        </Link>
      </div>
    );
  }

  const checkoutStatus = await reconcileCheckoutReturn({
    orderId: query.order,
    businessAccountId: businessId,
    canceled: query.canceled === "true",
  });
  const draft = await getHostProfileDraft(businessId);
  if (!draft) {
    return (
      <p className="text-sm text-foreground/60">
        Register and get your business account approved to publish a Hosts profile.
      </p>
    );
  }

  return (
    <BusinessPublicProfilePage draft={draft} checkoutStatus={checkoutStatus} />
  );
}
