"use client";
import { useEffect, useState } from "react";
import type { Place } from "@/lib/catalog";
import { api, Cards, useSession } from "./Shared";
export function Account() {
  const { user, ready, refresh } = useSession();
  const [newUser, toggle] = useState(false),
    [err, warn] = useState(""),
    [busy, set] = useState(false),
    [places, show] = useState<Place[]>([]);
  useEffect(() => {
    if (user?.favourites.length)
      api("lookup", { ids: user.favourites.slice(0, 100) })
        .then(show)
        .catch((e) => warn(e.message));
  }, [user]);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    set(true);
    warn("");
    try {
      await api(
        newUser ? "register" : "login",
        Object.fromEntries(new FormData(e.currentTarget)),
      );
      await refresh();
      const back = new URLSearchParams(location.search).get("return");
      if (
        back &&
        /^\/(explore|travel-planner|destinations)(\/|\?|$)/.test(back)
      )
        location.assign(back);
    } catch (e) {
      warn((e as Error).message);
    } finally {
      set(false);
    }
  }
  if (!ready) return <p>Opening profile…</p>;
  if (!user)
    return (
      <div className="split">
        <div>
          <small>Your Bharat360</small>
          <h1>{newUser ? "Create an account" : "Welcome back"}</h1>
          <p>
            Keep your favourite places and come back to your travel plans on any
            device.
          </p>
          <img className="photo" src="/images/taj-mahal.webp" alt="Taj Mahal" />
        </div>
        <form className="panel stack" onSubmit={submit}>
          <h2>{newUser ? "Join Bharat360" : "Sign in"}</h2>
          {newUser && (
            <label>
              Name
              <input
                name="name"
                maxLength={40}
                required
                autoComplete="given-name"
              />
            </label>
          )}
          <label>
            Email
            <input type="email" name="email" required autoComplete="email" />
          </label>
          <label>
            Password · 10 or more characters
            <input
              name="password"
              type="password"
              minLength={10}
              maxLength={160}
              required
              autoComplete={newUser ? "new-password" : "current-password"}
            />
          </label>
          {err && (
            <p className="notice" role="alert">
              {err}
            </p>
          )}
          <button className="primary" disabled={busy}>
            {newUser ? "Register" : "Sign in"}
          </button>
          <button
            type="button"
            onClick={() => {
              toggle(!newUser);
              warn("");
            }}
          >
            {newUser ? "Already registered? Sign in" : "Create an account"}
          </button>
        </form>
      </div>
    );
  return (
    <>
      <small>Your travel journal</small>
      <div className="between row">
        <h1>Namaste, {user.name}!</h1>
        <button
          className="outline"
          onClick={async () => {
            await api("logout", {});
            localStorage.removeItem("bharatDraft");
            location.assign("/");
          }}
        >
          Sign out
        </button>
      </div>
      <p>{user.email}</p>
      <section>
        <h2>Saved itineraries</h2>
        <div className="stack">
          {user.trips.map((t) => (
            <div className="panel row between" key={t.id}>
              <a href={"/travel-planner?trip=" + t.id}>
                {t.plan.title} · {t.plan.start} ↗
              </a>
              <button
                onClick={async () => {
                  if (confirm("Delete this saved itinerary?")) {
                    await api("delete-trip", { id: t.id });
                    await refresh();
                  }
                }}
              >
                Delete
              </button>
            </div>
          ))}
          <div>
            <a className="primary" href="/travel-planner">
              Plan a trip
            </a>
          </div>
        </div>
      </section>
      <section>
        <h2>Saved places</h2>
        {places.length ? (
          <Cards places={places} />
        ) : (
          <a href="/explore" className="textlink">
            Find somewhere to explore
          </a>
        )}
      </section>
    </>
  );
}
export function Contact() {
  const [note, set] = useState("");
  return (
    <form
      className="panel stack"
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        try {
          await api("contact", Object.fromEntries(new FormData(form)));
          form.reset();
          set("Thank you. Your message has been saved for the site operator.");
        } catch (e) {
          set((e as Error).message);
        }
      }}
    >
      <label>
        Reply email
        <input type="email" name="email" required />
      </label>
      <label>
        Message
        <textarea
          name="message"
          minLength={5}
          maxLength={2000}
          rows={5}
          required
        />
      </label>
      <button className="primary">Submit message</button>
      <p role="status">{note}</p>
    </form>
  );
}
