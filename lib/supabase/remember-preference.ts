import { cookies } from "next/headers";
import {
  REMEMBER_COOKIE_NAME,
  rememberPreferenceOptions,
} from "./cookies";

export async function setRememberPreference(enabled: boolean) {
  const store = await cookies();
  store.set(
    REMEMBER_COOKIE_NAME,
    enabled ? "1" : "",
    rememberPreferenceOptions(enabled)
  );
}
