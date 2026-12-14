/*
 * Spacebar as push-to-talk on a hardware keyboard: hold Space to key the radio, release to send.
 *
 * Works in the web build (`npx expo start`, then press w), where the browser gives global key
 * events. React Native has no hardware-key events on iOS, so on an iPhone, iPad or the iOS
 * Simulator the spacebar does nothing (that would need a custom native module and a
 * development build).
 *
 * Ignored while a text field has focus, so typing a transmission still types spaces.
 */
import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';

export const spaceKeyAvailable = Platform.OS === 'web';

function isTextField(el: EventTarget | null) {
  const e = el as HTMLElement | null;
  if (!e || !e.tagName) return false;
  const tag = e.tagName.toLowerCase();
  return tag === 'input' || tag === 'textarea' || tag === 'select' || e.isContentEditable;
}

export function usePttKey(onDown: () => void, onUp: () => void, enabled: boolean) {
  const h = useRef({ onDown, onUp, enabled });
  h.current = { onDown, onUp, enabled };

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    let held = false;
    const down = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || e.altKey || e.ctrlKey || e.metaKey) return;
      if (isTextField(e.target) || isTextField(document.activeElement)) return;
      e.preventDefault(); // don't scroll the page or "click" a focused button
      if (e.repeat || held || !h.current.enabled) return;
      held = true;
      h.current.onDown();
    };
    const up = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || !held) return;
      e.preventDefault();
      held = false;
      h.current.onUp();
    };
    // Releasing Space after switching windows never fires keyup: unkey on blur.
    const blur = () => { if (held) { held = false; h.current.onUp(); } };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', blur);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', blur);
      if (held) h.current.onUp();
    };
  }, []);
}
