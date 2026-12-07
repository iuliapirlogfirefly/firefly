"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { ImageUploader } from "@/components/events/image-uploader";
import { GenreMultiSelect } from "@/components/events/genre-multi-select";
import { LocationMapPicker } from "@/components/business/location-map-picker";
import { PendingButton } from "@/components/ui/pending-button";
import {
  EVENT_TYPES,
  formatEventTypeLabel,
} from "@/lib/constants/event-types";
import { saveHostProfile, type HostProfileInput } from "@/lib/actions/hosts";
import { createHostProfileCheckout } from "@/lib/actions/payments";
import type { HostProfileDraft } from "@/lib/queries/hosts";
import { BUCHAREST_CENTER } from "@/lib/utils/map-coords";
import type { EventType, Genre } from "@/types";

type Props = {
  draft: HostProfileDraft;
  checkoutStatus?: "paid" | "failed" | "pending" | null;
};

const inputClass =
  "w-full rounded-xl border border-firefly/20 bg-surface-2 px-3.5 py-2.5 text-sm outline-none focus:border-firefly/50";
const labelClass =
  "mb-1.5 block font-mono text-[10px] uppercase tracking-wider-2 text-foreground/45";

export function BusinessPublicProfilePage({ draft, checkoutStatus }: Props) {
  const t = useTranslations("business");
  const tAuth = useTranslations("auth");
  const tHosts = useTranslations("hosts");
  const tTypes = useTranslations("eventTypes");
  const tCommon = useTranslations("common");
  const tPremium = useTranslations("premium");
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [payPlan, setPayPlan] = useState<"month" | "year" | null>(null);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const [coverImageUrl, setCoverImageUrl] = useState(draft.coverImageUrl);
  const [aboutEn, setAboutEn] = useState(draft.aboutEn);
  const [aboutRo, setAboutRo] = useState(draft.aboutRo);
  const [includeLocation, setIncludeLocation] = useState(
    Boolean(draft.address)
  );
  const [address, setAddress] = useState(draft.address);
  const [lat, setLat] = useState(draft.lat ?? BUCHAREST_CENTER.lat);
  const [lng, setLng] = useState(draft.lng ?? BUCHAREST_CENTER.lng);
  const [gallery, setGallery] = useState(draft.gallery);
  const [websiteUrl, setWebsiteUrl] = useState(draft.websiteUrl);
  const [instagramUrl, setInstagramUrl] = useState(draft.instagramUrl);
  const [tiktokUrl, setTiktokUrl] = useState(draft.tiktokUrl);
  const [facebookUrl, setFacebookUrl] = useState(draft.facebookUrl);
  const [genres, setGenres] = useState<Genre[]>(draft.genres);
  const [genreOther, setGenreOther] = useState("");
  const [locationTypes, setLocationTypes] = useState<EventType[]>(
    draft.locationTypes
  );
  const [specialOfferEn, setSpecialOfferEn] = useState(draft.specialOfferEn);
  const [specialOfferRo, setSpecialOfferRo] = useState(draft.specialOfferRo);
  const [contactEmail, setContactEmail] = useState(draft.contactEmail);
  const [contactPhone, setContactPhone] = useState(draft.contactPhone);

  const payload = (): HostProfileInput => ({
    coverImageUrl,
    aboutEn,
    aboutRo,
    address: includeLocation ? address : "",
    lat: includeLocation ? lat : null,
    lng: includeLocation ? lng : null,
    gallery,
    websiteUrl,
    instagramUrl,
    tiktokUrl,
    facebookUrl,
    genres,
    locationTypes,
    specialOfferEn,
    specialOfferRo,
    contactEmail,
    contactPhone,
  });

  const save = () => {
    setError(null);
    setSaved(false);
    startTransition(async () => {
      const result = await saveHostProfile(payload());
      if (result.success) {
        setSaved(true);
        router.refresh();
      } else {
        setError(result.error);
      }
    });
  };

  const buy = (plan: "month" | "year") => {
    setError(null);
    if (!acceptedTerms) {
      setError(tPremium("mustAcceptLegal"));
      return;
    }
    setPayPlan(plan);
    startTransition(async () => {
      const savedProfile = await saveHostProfile(payload());
      if (!savedProfile.success) {
        setError(savedProfile.error);
        setPayPlan(null);
        return;
      }
      const result = await createHostProfileCheckout({
        plan,
        acceptedTerms: true,
      });
      if (result.success) {
        window.location.href = result.data.url;
        return;
      }
      setError(result.error);
      setPayPlan(null);
    });
  };

  const toggleType = (type: EventType) => {
    setLocationTypes((current) =>
      current.includes(type)
        ? current.filter((item) => item !== type)
        : [...current, type]
    );
  };

  const liveDate = draft.entitledUntil
    ? new Date(draft.entitledUntil).toLocaleDateString()
    : "";

  return (
    <div data-route="business-public-profile">
      <div className="mb-3 font-mono text-xs uppercase tracking-wider-2 text-firefly">
        {t("publicProfileEyebrow")}
      </div>
      <h1 className="font-heading text-4xl font-bold">
        {t.rich("publicProfileHeadline", {
          glow: (chunks) => (
            <span className="text-gradient-firefly">{chunks}</span>
          ),
        })}
      </h1>
      <p className="mt-3 max-w-2xl text-foreground/65">{t("publicProfileIntro")}</p>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <span
          className={`rounded-full px-3 py-1 font-mono text-[10px] uppercase tracking-wider-2 ${
            draft.live
              ? "bg-firefly/15 text-firefly"
              : "bg-foreground/10 text-foreground/60"
          }`}
        >
          {draft.live ? t("publicProfileLive") : t("publicProfileLocked")}
        </span>
        {draft.live && liveDate ? (
          <span className="text-sm text-foreground/60">
            {t("publicProfileLiveUntil", { date: liveDate })}
          </span>
        ) : null}
        <span className="text-sm text-foreground/55">
          {t("savesCount", { count: draft.saveCount })}
        </span>
        <span className="text-sm text-foreground/55">
          {t("viewsCount", { count: draft.viewCount })}
        </span>
        {draft.live && draft.slug ? (
          <Link
            href={`/hosts/${draft.slug}`}
            className="text-sm text-firefly underline-offset-2 hover:underline"
          >
            {t("viewPublicProfile")}
          </Link>
        ) : null}
      </div>

      {checkoutStatus === "paid" ? (
        <p className="mt-4 rounded-xl bg-firefly/10 px-4 py-3 text-sm text-firefly">
          {t("publicProfileLive")}
        </p>
      ) : null}
      {checkoutStatus === "failed" ? (
        <p className="mt-4 text-sm text-destructive" role="alert">
          {tPremium("paymentFailedLabel")}
        </p>
      ) : null}
      {error ? (
        <p className="mt-4 text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}
      {saved ? (
        <p className="mt-4 text-sm text-firefly" role="status">
          {t("profileSaved")}
        </p>
      ) : null}

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_280px]">
        <form
          className="glass space-y-6 rounded-3xl p-6"
          onSubmit={(event) => {
            event.preventDefault();
            save();
          }}
        >
          <ImageUploader
            value={coverImageUrl}
            onChange={setCoverImageUrl}
            label={t("coverPhoto")}
          />
          <label className="block">
            <span className={labelClass}>{t("aboutEn")}</span>
            <textarea
              value={aboutEn}
              onChange={(event) => setAboutEn(event.target.value)}
              rows={4}
              className={inputClass}
            />
          </label>
          <label className="block">
            <span className={labelClass}>{t("aboutRo")}</span>
            <textarea
              value={aboutRo}
              onChange={(event) => setAboutRo(event.target.value)}
              rows={4}
              className={inputClass}
            />
          </label>

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={includeLocation}
              onChange={(event) => setIncludeLocation(event.target.checked)}
              className="accent-firefly"
            />
            {t("includeLocation")}
          </label>
          {includeLocation ? (
            <LocationMapPicker
              address={address}
              onAddressChange={setAddress}
              lat={lat}
              lng={lng}
              onCoordsChange={(nextLat, nextLng) => {
                setLat(nextLat);
                setLng(nextLng);
              }}
              inputClassName={inputClass}
              labelClassName={labelClass}
            />
          ) : null}

          <div>
            <span className={labelClass}>{tHosts("gallery")}</span>
            <ImageUploader value={gallery} onChange={setGallery} multiple />
          </div>

          <GenreMultiSelect
            value={genres}
            onChange={setGenres}
            otherName={genreOther}
            onOtherNameChange={setGenreOther}
          />

          <div>
            <span className={labelClass}>{tHosts("place")}</span>
            <div className="flex flex-wrap gap-2">
              {EVENT_TYPES.map((type) => {
                const selected = locationTypes.includes(type);
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => toggleType(type)}
                    className={`rounded-full border px-3 py-1.5 text-xs ${
                      selected
                        ? "border-firefly bg-firefly/15 text-firefly"
                        : "border-firefly/20 text-foreground/70"
                    }`}
                  >
                    {formatEventTypeLabel(type, tTypes)}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className={labelClass}>{tHosts("website")}</span>
              <input
                value={websiteUrl}
                onChange={(event) => setWebsiteUrl(event.target.value)}
                className={inputClass}
                placeholder="https://"
              />
            </label>
            <label className="block">
              <span className={labelClass}>{tHosts("instagram")}</span>
              <input
                value={instagramUrl}
                onChange={(event) => setInstagramUrl(event.target.value)}
                className={inputClass}
                placeholder="https://"
              />
            </label>
            <label className="block">
              <span className={labelClass}>{tHosts("tiktok")}</span>
              <input
                value={tiktokUrl}
                onChange={(event) => setTiktokUrl(event.target.value)}
                className={inputClass}
                placeholder="https://"
              />
            </label>
            <label className="block">
              <span className={labelClass}>{tHosts("facebook")}</span>
              <input
                value={facebookUrl}
                onChange={(event) => setFacebookUrl(event.target.value)}
                className={inputClass}
                placeholder="https://"
              />
            </label>
          </div>

          <label className="block">
            <span className={labelClass}>{t("offerEn")}</span>
            <textarea
              value={specialOfferEn}
              onChange={(event) => setSpecialOfferEn(event.target.value)}
              rows={3}
              className={inputClass}
            />
          </label>
          <label className="block">
            <span className={labelClass}>{t("offerRo")}</span>
            <textarea
              value={specialOfferRo}
              onChange={(event) => setSpecialOfferRo(event.target.value)}
              rows={3}
              className={inputClass}
            />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className={labelClass}>{t("contactEmail")}</span>
              <input
                value={contactEmail}
                onChange={(event) => setContactEmail(event.target.value)}
                className={inputClass}
                type="email"
              />
            </label>
            <label className="block">
              <span className={labelClass}>{t("contactPhone")}</span>
              <input
                value={contactPhone}
                onChange={(event) => setContactPhone(event.target.value)}
                className={inputClass}
              />
            </label>
          </div>

          <PendingButton
            type="submit"
            pending={pending && !payPlan}
            pendingLabel={tCommon("saving")}
            className="rounded-full bg-firefly px-5 py-2.5 text-sm font-medium text-primary-foreground"
          >
            {tCommon("save")}
          </PendingButton>
        </form>

        <aside className="glass h-fit space-y-4 rounded-3xl p-5">
          <div className="font-mono text-[10px] uppercase tracking-wider-2 text-firefly">
            {draft.live ? t("publicProfileLive") : t("publicProfileLocked")}
          </div>
          <label className="flex items-start gap-2 text-sm text-foreground/80">
            <input
              type="checkbox"
              checked={acceptedTerms}
              onChange={(event) => setAcceptedTerms(event.target.checked)}
              className="mt-0.5 accent-firefly"
            />
            <span>
              {tAuth("agreeTermsPrefix")}{" "}
              <Link href="/terms" className="text-firefly underline-offset-2 hover:underline">
                {tAuth("termsLink")}
              </Link>{" "}
              {tAuth("agreeTermsMiddle")}{" "}
              <Link href="/privacy" className="text-firefly underline-offset-2 hover:underline">
                {tAuth("privacyLink")}
              </Link>
              .
            </span>
          </label>
          <PendingButton
            type="button"
            pending={payPlan === "month"}
            pendingLabel={tPremium("redirecting")}
            disabled={!acceptedTerms}
            onClick={() => buy("month")}
            className="w-full rounded-full bg-firefly py-2.5 text-sm font-medium text-primary-foreground disabled:opacity-40"
          >
            {t("buyMonth")}
          </PendingButton>
          <PendingButton
            type="button"
            pending={payPlan === "year"}
            pendingLabel={tPremium("redirecting")}
            disabled={!acceptedTerms}
            onClick={() => buy("year")}
            className="w-full rounded-full border border-firefly/30 py-2.5 text-sm text-firefly disabled:opacity-40"
          >
            {t("buyYear")}
          </PendingButton>
        </aside>
      </div>
    </div>
  );
}
