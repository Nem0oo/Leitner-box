import { createCardAudio } from "./cardAudio";
import { loadMediaBlob } from "./media";
import { isMuted } from "./sound";

/** The app-wide player, unlocked by taps and key presses anywhere in the app. */
export const cardAudio = createCardAudio({ element: new Audio(), loadBlob: loadMediaBlob, isMuted });

for (const gesture of ["click", "keydown"]) {
  document.addEventListener(gesture, () => cardAudio.unlock(), { capture: true });
}
