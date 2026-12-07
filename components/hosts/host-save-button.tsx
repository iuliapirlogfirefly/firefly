"use client";

import { Heart } from "lucide-react";
import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { saveHost, unsaveHost } from "@/lib/actions/hosts";
import { useSession } from "@/components/session-provider";

type Props = {
  hostId: string;
  initialSaved: boolean;
};

export function HostSaveButton({ hostId, initialSaved }: Props) {
  const t = useTranslations("hosts");
  const session = useSession();
  const router = useRouter();
  const [saved, setSaved] = useState(initialSaved);
  const [pending, startTransition] = useTransition();

  const toggle = () => {
    if (!session.userId) {
      router.push("/auth");
      return;
    }
    const next = !saved;
    setSaved(next);
    startTransition(async () => {
      const result = next ? await saveHost(hostId) : await unsaveHost(hostId);
      if (!result.success) setSaved(!next);
    });
  };

  return (
    <button
      type="button"
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        toggle();
      }}
      disabled={pending}
      aria-pressed={saved}
      className="inline-flex items-center gap-1.5 rounded-full border border-firefly/30 bg-background/70 px-3 py-1.5 text-xs text-firefly backdrop-blur-sm transition-colors hover:bg-firefly/10 disabled:opacity-50"
    >
      <Heart className={`h-3.5 w-3.5 ${saved ? "fill-firefly" : ""}`} />
      {saved ? t("saved") : t("save")}
    </button>
  );
}
