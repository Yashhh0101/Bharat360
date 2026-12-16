"use client";
import { useEffect, useState } from "react";
import { api, useSession } from "./Shared";
import {
  type Area,
  type Plan,
  type Place,
  interests,
  directions,
} from "@/lib/catalog";
import { exportText } from "@/lib/planning";
import {
  ArrowDown,
  ArrowUp,
  BookmarkPlus,
  Copy,
  Download,
  MapPinned,
  Plus,
  Sparkles,
  X,
} from "lucide-react";

function Admission({ day, foreign }: { day: Place[]; foreign: boolean }) {
  const known = day.flatMap((p) => {
    const fee = foreign ? p.feeInternational : p.feeIndian;
    return fee == null ? [] : [fee];
  });
  if (!day.length) return null;
  return (
    <p>
      {known.length
        ? "Known base admission ₹" +
          known.reduce((a, b) => a + b, 0) +
          " per adult for " +
          known.length +
          " of " +
          day.length +
          " stops."
        : "Admission unknown."}{" "}
      Transport, meals and extras excluded.
    </p>
  );
}
function Guide({ add }: { add: (p: Place) => void }) {
  const [msg, say] = useState("Try “forts in Rajasthan” or “Taj Mahal”."),
    [places, set] = useState<Place[]>([]),
    [busy, pending] = useState(false);
  return (
    <div className="panel guide noprint">
      <small>
        <Sparkles size={16} /> Bharat Guide
      </small>
      <h3>Where do you want to go?</h3>
      <form
        className="row"
        onSubmit={async (e) => {
          e.preventDefault();
          pending(true);
          try {
            const result = await api(
              "guide",
              Object.fromEntries(new FormData(e.currentTarget)),
            );
            say(result.message);
            set(result.places);
          } catch (e) {
            say((e as Error).message);
          } finally {
            pending(false);
          }
        }}
      >
        <input
          type="search"
          aria-label="Ask Bharat Guide"
          placeholder="Ask about a place or interest"
          name="q"
          required
          minLength={2}
          maxLength={150}
        />
        <button className="outline" disabled={busy}>
          Ask
        </button>
      </form>
      <p aria-live="polite">{msg}</p>
      {places.map((p) => (
        <div className="row between stop" key={p.id}>
          <a href={p.url}>{p.name} ↗</a>
          <button
            className="icon"
            aria-label={"Add " + p.name}
            onClick={() => add(p)}
          >
            <Plus size={15} />
          </button>
        </div>
      ))}
    </div>
  );
}

export default function Travel({
  states,
  anchor,
}: {
  states: Area[];
  anchor?: Place;
}) {
  const { user, ready } = useSession();
  const [state, choose] = useState(
      anchor?.stateId || states.find((s) => s.slug === "uttar-pradesh")!.id,
    ),
    [districts, options] = useState<Area[]>([]),
    [district, area] = useState(anchor?.districtId || "");
  const [plan, edit] = useState<Plan>(),
    [note, say] = useState(""),
    [saving, busy] = useState(false),
    [trip, select] = useState<string>();
  useEffect(() => {
    let cancel = false;
    api("districts?state=" + state)
      .then((rows) => {
        if (!cancel) options(rows);
      })
      .catch((e) => say(e.message));
    return () => {
      cancel = true;
    };
  }, [state]);
  useEffect(() => {
    if (!ready) return;
    const key = new URLSearchParams(location.search).get("trip");
    const saved = user?.trips.find((t) => t.id === key);
    if (saved) {
      edit(saved.plan);
      select(saved.id);
      return;
    }
    try {
      const draft = JSON.parse(
        localStorage.getItem("bharatDraft") || "null",
      ) as Plan | null;
      if (anchor) {
        const a = draft || {
          title: anchor.name + " trip",
          start: "",
          days: [[]],
          budget: 0,
          traveller: "Solo",
          notes: "",
        };
        if (!a.days.flat().some((p) => p.id === anchor.id)) {
          if (a.days.at(-1)!.length === 3 && a.days.length < 14)
            a.days.push([]);
          if (a.days.at(-1)!.length < 3) a.days.at(-1)!.push(anchor);
          else say("The draft is full. Remove a stop before adding another.");
        }
        edit(a);
      } else if (draft) edit(draft);
    } catch {
      say("Could not read the local draft.");
    }
  }, [ready, user, anchor]);
  useEffect(() => {
    if (plan) localStorage.setItem("bharatDraft", JSON.stringify(plan));
  }, [plan]);
  function add(place: Place) {
    const a = plan
      ? structuredClone(plan)
      : {
          title: place.name + " trip",
          start: "",
          days: [[]] as Place[][],
          budget: 0,
          traveller: "Solo",
          notes: "",
        };
    if (a.days.flat().some((p) => p.id === place.id)) {
      say("Already in your itinerary.");
      return;
    }
    if (a.days.at(-1)!.length >= 3) {
      if (a.days.length >= 14) {
        say("Your trip is full.");
        return;
      }
      a.days.push([]);
    }
    a.days.at(-1)!.push(place);
    edit(a);
    say("Added " + place.name);
  }
  async function generate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    busy(true);
    say("");
    const raw = Object.fromEntries(new FormData(e.currentTarget));
    try {
      const data = await api("plan", {
        ...raw,
        state,
        district: district || undefined,
        categories: raw.interest ? [raw.interest] : [],
        accessible: !!raw.accessible,
        anchor:
          anchor &&
          state === anchor.stateId &&
          (!district || district === anchor.districtId)
            ? anchor.id
            : undefined,
      });
      select(undefined);
      edit(data);
    } catch (e) {
      say((e as Error).message);
    } finally {
      busy(false);
    }
  }
  async function save() {
    if (!plan) return;
    if (!user) {
      location.assign("/profile?return=/travel-planner");
      return;
    }
    try {
      busy(true);
      const result = await api("save", {
        ...plan,
        id: trip,
        days: plan.days.map((d) => d.map((p) => p.id)),
      });
      select(result.id);
      say("Saved to your profile.");
    } catch (e) {
      say((e as Error).message);
    } finally {
      busy(false);
    }
  }
  function change(day: number, j: number, action: number) {
    if (!plan) return;
    const days = structuredClone(plan.days),
      a = days[day];
    if (action === 0) a.splice(j, 1);
    else [a[j], a[j + action]] = [a[j + action], a[j]];
    edit({ ...plan, days });
  }
  async function share() {
    if (!plan) return;
    try {
      if (navigator.share)
        await navigator.share({ title: plan.title, text: exportText(plan) });
      else {
        await navigator.clipboard.writeText(exportText(plan));
        say("Itinerary and map links copied.");
      }
    } catch {
      say("Sharing unavailable. Use Download to save a copy.");
    }
  }
  return (
    <>
      <div className="noprint">
        <small>Travel planner</small>
        <h1>Plan your journey</h1>
      </div>
      <div className="planner">
        <form className="stack panel noprint" onSubmit={generate}>
          <label>
            State or territory
            <select
              value={state}
              onChange={(e) => {
                choose(e.target.value);
                area("");
              }}
            >
              {states.map((s) => (
                <option value={s.id} key={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            District
            <select value={district} onChange={(e) => area(e.target.value)}>
              <option value="">All districts</option>
              {districts.map((d) => (
                <option value={d.id} key={d.id}>
                  {d.name} ({d.count})
                </option>
              ))}
            </select>
          </label>
          <label>
            Interest
            <select name="interest">
              <option value="">All experiences</option>
              {interests.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <div className="row">
            <label>
              Start date
              <input name="date" type="date" />
            </label>
            <label>
              Travellers
              <select name="traveller">
                {["Solo", "Couple", "Family", "International", "Friends"].map(
                  (s) => (
                    <option key={s}>{s}</option>
                  ),
                )}
              </select>
            </label>
          </div>
          <div className="row">
            <label>
              Trip length
              <select name="days">
                {Array.from({ length: 14 }, (_, i) => (
                  <option key={i} value={i + 1}>
                    {i === 1
                      ? "Weekend · 2 days"
                      : i + 1 + (i ? " days" : " day")}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Hours per day
              <input
                name="hours"
                type="number"
                min={1}
                max={12}
                defaultValue={9}
              />
            </label>
          </div>
          <label>
            Daily budget in ₹
            <input
              type="number"
              min={0}
              max={100000000}
              placeholder="Optional"
              name="budget"
            />
          </label>
          <label style={{ flexDirection: "row" }}>
            <input type="checkbox" name="accessible" />
            Verified wheelchair access only
          </label>
          <button disabled={saving} className="primary">
            <Sparkles size={16} />
            {plan ? "Generate a new plan" : "Generate itinerary"}
          </button>
          <p>
            Suggestions use catalogue matches and proximity. Check hours,
            admission and travel times with the venue before going.
          </p>
        </form>
        <div className="stack">
          {note && (
            <div role="status" className="notice">
              {note}
            </div>
          )}
          {plan ? (
            <div className="panel stack">
              <div className="row between">
                <small>
                  {plan.traveller} · {plan.days.length} day trip
                </small>
                <button
                  className="noprint"
                  onClick={() => {
                    localStorage.removeItem("bharatDraft");
                    edit(undefined);
                    select(undefined);
                    say("");
                  }}
                >
                  Clear draft
                </button>
              </div>
              <label>
                Trip name
                <input
                  maxLength={100}
                  value={plan.title}
                  onChange={(e) => edit({ ...plan, title: e.target.value })}
                />
              </label>
              {plan.budget > 0 && (
                <p>
                  Planned allowance ₹
                  {(plan.budget * plan.days.length).toLocaleString("en-IN")} · ₹
                  {plan.budget} a day. Actual prices may vary.
                </p>
              )}
              {plan.days.map((day, i) => (
                <div key={i}>
                  <div className="row between">
                    <h3>
                      Day {i + 1}{" "}
                      {plan.start &&
                        "· " +
                          new Date(
                            Date.parse(plan.start) + 86400000 * i,
                          ).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            timeZone: "UTC",
                          })}
                    </h3>
                    {day.length > 0 && (
                      <a
                        className="textlink"
                        href={directions(day)}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <MapPinned size={15} /> Route map
                      </a>
                    )}
                  </div>
                  {day.map((p, j) => (
                    <div key={p.id} className="row between stop">
                      <div>
                        <small>{["Morning", "Afternoon", "Evening"][j]}</small>
                        <br />
                        <a href={p.url}>{p.name} ↗</a>
                        <p>
                          {p.district || p.state} · {p.categories[0]}
                          {p.hours ? " · " + p.hours : ""}
                        </p>
                      </div>
                      <div className="row noprint">
                        <button
                          disabled={!j}
                          aria-label="Move up"
                          onClick={() => change(i, j, -1)}
                        >
                          <ArrowUp size={16} />
                        </button>
                        <button
                          disabled={j === day.length - 1}
                          aria-label="Move down"
                          onClick={() => change(i, j, 1)}
                        >
                          <ArrowDown size={16} />
                        </button>
                        <button
                          aria-label={"Remove " + p.name}
                          onClick={() => change(i, j, 0)}
                        >
                          <X size={17} />
                        </button>
                      </div>
                    </div>
                  ))}
                  <Admission
                    day={day}
                    foreign={plan.traveller === "International"}
                  />
                  {!day.length && (
                    <p>
                      No additional matches. Add a stop from Bharat Guide or
                      broaden the search.
                    </p>
                  )}
                </div>
              ))}
              <label>
                Trip notes
                <textarea
                  value={plan.notes}
                  maxLength={3000}
                  onChange={(e) => edit({ ...plan, notes: e.target.value })}
                />
              </label>
              <div className="row noprint">
                <button
                  onClick={save}
                  disabled={saving || !plan.days.flat().length}
                  className="primary"
                >
                  <BookmarkPlus size={16} />
                  {user ? "Save trip" : "Sign in to save"}
                </button>
                <button onClick={share} className="outline">
                  <Copy size={15} />
                  Share
                </button>
                <a
                  className="outline"
                  download="Bharat360-trip.txt"
                  href={
                    "data:text/plain;charset=utf-8," +
                    encodeURIComponent(exportText(plan))
                  }
                >
                  <Download size={15} />
                  Download
                </a>
              </div>
            </div>
          ) : (
            <img
              className="photo planPic"
              alt="Hawa Mahal in Jaipur"
              src="/images/hawa-mahal.webp"
            />
          )}
          <Guide add={add} />
        </div>
      </div>
    </>
  );
}
