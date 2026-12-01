/**
 * Automatic playback of the audio attached to the visible face of a card.
 *
 * Every audio goes through one shared element: iOS only lets an element play
 * without a tap once that same element has played during a user gesture, so
 * `unlock()` is called on gestures. An audio the browser refused to start is
 * played by the next unlock.
 */

/** Two silent samples, enough for a gesture to unlock the element. */
export const SILENCE = "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQQAAAAAAAAA";

interface AudioElement {
  src: string;
  onended: ((...args: never[]) => unknown) | null;
  play(): Promise<void>;
  pause(): void;
}

interface Deps {
  element: AudioElement;
  loadBlob: (hash: string) => Promise<Blob | null>;
  isMuted: () => boolean;
  createUrl?: (blob: Blob) => string;
  revokeUrl?: (url: string) => void;
}

export interface CardAudio {
  /** Replace whatever is playing by the audios among `hashes`, in order. */
  play(hashes: string[]): Promise<void>;
  stop(): void;
  /** Call from a user gesture. */
  unlock(): void;
}

export function createCardAudio({
  element,
  loadBlob,
  isMuted,
  createUrl = (blob) => URL.createObjectURL(blob),
  revokeUrl = (url) => URL.revokeObjectURL(url),
}: Deps): CardAudio {
  let request = 0;
  let urls: string[] = [];
  let blocked = false;
  let unlocked = false;

  function start(src: string) {
    element.src = src;
    resume();
  }

  function resume() {
    const current = request;
    blocked = false;
    element.play().then(
      () => {
        unlocked = true;
      },
      (err: unknown) => {
        if (current === request && (err as Error)?.name === "NotAllowedError") blocked = true;
      },
    );
  }

  function stop() {
    request++;
    blocked = false;
    element.onended = null;
    element.pause();
    urls.forEach((url) => revokeUrl(url));
    urls = [];
  }

  async function play(hashes: string[]) {
    stop();
    if (isMuted()) return;
    const current = request;
    const blobs = await Promise.all(hashes.map((h) => loadBlob(h).catch(() => null)));
    if (current !== request) return;
    urls = blobs.filter((b): b is Blob => b !== null && b.type.startsWith("audio/")).map((b) => createUrl(b));
    if (urls.length === 0) return;

    let index = 0;
    element.onended = () => {
      index++;
      if (index < urls.length) start(urls[index]);
    };
    start(urls[0]);
  }

  function unlock() {
    if (blocked) resume();
    else if (!unlocked && urls.length === 0) start(SILENCE);
  }

  return { play, stop, unlock };
}
