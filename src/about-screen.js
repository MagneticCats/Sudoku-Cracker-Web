// The About screen. Its text is in index.html.

export function createAboutScreen({ onBack }) {
  const meow = new Audio("sounds/meow.m4a");
  meow.preload = "none"; // Only fetched if someone taps the cat

  document.querySelector("#cat").addEventListener("click", () => {
    meow.currentTime = 0; // So that tapping again restarts it
    meow.play().catch(() => {}); // No sound is no great loss
  });
  document.querySelector("#about-back").addEventListener("click", onBack);

  return { focus: () => document.querySelector("#about-title").focus() };
}
