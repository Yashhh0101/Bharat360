export const modes = ["auto", "morning", "evening", "night"] as const;
export type Choice = (typeof modes)[number];
export type Mode = Exclude<Choice, "auto">;
export function getSceneMode(date = new Date(), india = false): Mode {
  const h = india
    ? new Date(date.getTime() + 19800000).getUTCHours()
    : date.getHours();
  return h >= 5 && h < 15 ? "morning" : h >= 15 && h < 19 ? "evening" : "night";
}
export function watchTime(
  update: (mode: Mode) => void,
  choice: Choice,
  india: boolean,
  sim?: string,
) {
  let timer: ReturnType<typeof setTimeout>;
  function tick() {
    clearTimeout(timer);
    const date = new Date();
    if (sim) date.setHours(...(sim.split(":").map(Number) as [number, number]));
    update(choice === "auto" ? getSceneMode(date, india) : choice);
    if (choice === "auto")
      timer = setTimeout(tick, 60000 - (Date.now() % 60000));
  }
  tick();
  window.addEventListener("focus", tick);
  window.addEventListener("pageshow", tick);
  document.addEventListener("visibilitychange", tick);
  return () => {
    clearTimeout(timer);
    window.removeEventListener("focus", tick);
    window.removeEventListener("pageshow", tick);
    document.removeEventListener("visibilitychange", tick);
  };
}
