"use client";

import { useCallback } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

/**
 * Tab/filter state backed by the URL query string.
 *
 * Values are written with URLSearchParams, so they are always properly
 * URL-encoded (spaces, &, =, unicode, …) and shareable/bookmarkable —
 * e.g. /dashboard/notifications?filter=unread. Passing the default value
 * removes the param entirely to keep URLs clean.
 *
 * Requires a Suspense boundary above (the dashboard/admin layouts provide one).
 */
export function useUrlState(
  key: string,
  defaultValue: string
): [string, (value: string) => void] {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const value = searchParams.get(key) ?? defaultValue;

  const setValue = useCallback(
    (next: string) => {
      // Read fresh params at call time so sequential single-param updates settle correctly.
      const params = new URLSearchParams(window.location.search);
      if (next === defaultValue) params.delete(key);
      else params.set(key, next);
      const qs = params.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [key, defaultValue, pathname, router]
  );

  return [value, setValue];
}
