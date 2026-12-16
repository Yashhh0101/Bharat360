import { type Place, type Plan } from "./catalog";
function distance(a: Place, b: Place) {
  return Math.hypot(
    a.lat - b.lat,
    (a.lon - b.lon) * Math.cos((a.lat * Math.PI) / 180),
  );
}
export function sequence(places: Place[], days: number, slots: number) {
  const left = [...places],
    out: Place[][] = [];
  let last = left[0];
  for (let i = 0; i < days; i++) {
    const today = [];
    for (let j = 0; j < slots && left.length; j++) {
      left.sort((a, b) => distance(last, a) - distance(last, b));
      last = left.shift()!;
      today.push(last);
    }
    out.push(today);
  }
  return out;
}
export function exportText(plan: Plan) {
  return [
    plan.title,
    plan.start,
    plan.traveller,
    plan.budget ? "Daily allowance INR " + plan.budget : "",
    plan.notes,
    ...plan.days.map((day, i) =>
      [
        "Day " + (i + 1),
        ...day.map(
          (p, j) =>
            ["Morning", "Afternoon", "Evening"][j] +
            " • " +
            p.name +
            " (" +
            p.state +
            ") https://maps.google.com/?q=" +
            p.lat +
            "," +
            p.lon,
        ),
      ].join("\n"),
    ),
  ].join("\n");
}
