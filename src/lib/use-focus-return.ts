"use client";

import { useEffect, useRef } from "react";

/**
 * useFocusReturn — restores focus to the element that opened a sheet/dialog.
 *
 * The trigger DOM node can be re-created by table re-renders, so we re-query it
 * by a stable `data-focus-return` attribute and retry briefly past Radix's own
 * close-focus (which targets <body>). Returns a `capture(el)` to call on open.
 */
export function useFocusReturn(open: boolean) {
  const idRef = useRef<string | null>(null);
  const wasOpen = useRef(false);

  function capture(el: HTMLElement | null) {
    idRef.current = el?.getAttribute("data-focus-return") ?? null;
  }

  useEffect(() => {
    if (wasOpen.current && !open) {
      const id = idRef.current;
      if (id) {
        const timers = [0, 120, 300, 500].map((ms) =>
          setTimeout(() => {
            const el = document.querySelector<HTMLElement>(
              `[data-focus-return="${id}"]`,
            );
            if (el && document.activeElement !== el) el.focus();
          }, ms),
        );
        return () => timers.forEach(clearTimeout);
      }
    }
    wasOpen.current = open;
  }, [open]);

  return capture;
}
