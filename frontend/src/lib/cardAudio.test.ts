import { describe, expect, it, vi } from "vitest";
import { createCardAudio, SILENCE } from "./cardAudio";

function setup(blobs: Record<string, Blob | Promise<Blob | null>>, { blocked = false, muted = false } = {}) {
  const state = { blocked, muted };
  const played: string[] = [];
  const element = {
    src: "",
    onended: null as (() => void) | null,
    play: vi.fn(async () => {
      if (state.blocked) throw new DOMException("blocked", "NotAllowedError");
      played.push(element.src);
    }),
    pause: vi.fn(),
  };
  let n = 0;
  const revoke = vi.fn();
  const audio = createCardAudio({
    element,
    loadBlob: async (hash) => (await blobs[hash]) ?? null,
    isMuted: () => state.muted,
    createUrl: () => `blob:${++n}`,
    revokeUrl: revoke,
  });
  return { audio, element, played, revoke, state };
}

const wav = () => new Blob(["x"], { type: "audio/x-wav" });
const png = () => new Blob(["x"], { type: "image/png" });

describe("card audio", () => {
  it("plays the audio of a face and ignores its other media", async () => {
    const { audio, played } = setup({ img: png(), a: wav() });
    await audio.play(["img", "a"]);
    expect(played).toEqual(["blob:1"]);
  });

  it("chains several audios of the same face", async () => {
    const { audio, element, played } = setup({ a: wav(), b: wav() });
    await audio.play(["a", "b"]);
    element.onended?.();
    expect(played).toEqual(["blob:1", "blob:2"]);
  });

  it("stays silent when the sound is muted", async () => {
    const { audio, played } = setup({ a: wav() }, { muted: true });
    await audio.play(["a"]);
    expect(played).toEqual([]);
  });

  it("drops a face still loading when another one is shown", async () => {
    let release!: (b: Blob) => void;
    const slow = new Promise<Blob>((resolve) => (release = resolve));
    const { audio, element, played } = setup({ slow, b: wav() });
    const first = audio.play(["slow"]);
    await audio.play(["b"]);
    release(wav());
    await first;
    expect(played).toEqual(["blob:1"]);
    expect(element.src).toBe("blob:1");
  });

  it("stops and releases the previous audio when showing a face without audio", async () => {
    const { audio, element, revoke } = setup({ a: wav() });
    await audio.play(["a"]);
    await audio.play([]);
    expect(element.pause).toHaveBeenCalled();
    expect(revoke).toHaveBeenCalledWith("blob:1");
  });

  it("plays an audio blocked by the browser at the first user gesture", async () => {
    const { audio, played, state } = setup({ a: wav() }, { blocked: true });
    await audio.play(["a"]);
    expect(played).toEqual([]);
    state.blocked = false;
    audio.unlock();
    expect(played).toEqual(["blob:1"]);
  });

  it("unlocks the element with silence when nothing is waiting, once", async () => {
    const { audio, played } = setup({});
    audio.unlock();
    await Promise.resolve();
    audio.unlock();
    expect(played).toEqual([SILENCE]);
  });

  it("survives a media that cannot be loaded", async () => {
    const { audio, played } = setup({ a: wav(), ko: Promise.reject(new Error("offline")) });
    await audio.play(["ko", "a"]);
    expect(played).toEqual(["blob:1"]);
  });
});
