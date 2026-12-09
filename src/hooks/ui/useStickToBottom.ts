import { useLayoutEffect, useRef } from "react";

/** Distance from the end (px) under which the reader is "at the bottom". */
const NEAR_BOTTOM_PX = 120;

/**
 * Chat scrolling: opens at the last message and follows new ones, unless the
 * reader scrolled up to read something older. `resetKey` (the conversation)
 * jumps to the end again.
 */
export function useStickToBottom<T extends HTMLElement>(count: number, resetKey: string) {
  const ref = useRef<T>(null);
  const lastKey = useRef<string | null>(null);

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const isNew = lastKey.current !== resetKey;
    lastKey.current = resetKey;
    const distance = element.scrollHeight - element.scrollTop - element.clientHeight;
    if (isNew || distance < NEAR_BOTTOM_PX + element.clientHeight / 2) {
      element.scrollTop = element.scrollHeight;
    }
  }, [count, resetKey]);

  return ref;
}
