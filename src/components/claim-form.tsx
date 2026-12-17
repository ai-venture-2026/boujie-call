"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { US_STATES } from "@/lib/us-states";
import type { ClaimPiece } from "@/lib/call-view";
import { claimCall } from "@/lib/claim";
import type { Extra } from "@/lib/content";

const field = "h-12 w-full border border-ink/40 bg-white/80 px-4 text-base text-ink focus:border-ink";

const pill = "grid h-11 min-w-14 place-items-center rounded-full border-[0.5px] border-ink/25 px-4 text-base transition-colors has-checked:border-pink has-checked:bg-blush has-focus-visible:outline-2";

type Choice = { colour: string; size: string };

// The claim page's open state: the photos beside the form follow the colour chosen for each piece, so the
// layout lives here with the choices. children is the headline and note: first on phones, above the form beside the
// photos on wider screens.
export function ClaimGift({ token, recipientName, pieces, extras, children }: { token: string; recipientName: string; pieces: ClaimPiece[]; extras: Extra[]; children: React.ReactNode }) {
  const [choices, setChoices] = useState<Choice[]>(() => pieces.map(() => ({ colour: "", size: "" })));
  const photoOf = (p: ClaimPiece, i: number) => {
    const shown = p.colours.find((c) => c.name === choices[i].colour) ?? p.colours[0];
    return { src: shown?.photo ?? "", alt: choices[i].colour ? `${p.piece} in ${choices[i].colour}` : p.piece };
  };
  return (
    <div className="grid gap-10 md:grid-cols-2 md:grid-rows-[auto_1fr] md:gap-x-16 md:gap-y-0">
      <div className="md:col-start-2 md:row-start-1">{children}</div>
      <div className={`md:col-start-1 md:row-span-2 md:row-start-1 ${pieces.length > 1 ? "grid grid-cols-2 content-start gap-3" : ""}`}>
        {pieces.map((p, i) => {
          const photo = photoOf(p, i);
          return (
            <div key={i} className={`relative aspect-[3/4] overflow-hidden bg-stone ${pieces.length > 1 && i === 0 ? "col-span-2" : ""}`}>
              {photo.src && <Image src={photo.src} alt={photo.alt} fill priority={i === 0} sizes={i === 0 ? "(min-width: 768px) 45vw, 100vw" : "(min-width: 768px) 22vw, 50vw"} className="object-cover" />}
            </div>
          );
        })}
      </div>
      <div className="md:col-start-2 md:row-start-2">
        <ClaimForm token={token} recipientName={recipientName} pieces={pieces} extras={extras} choices={choices} setChoices={setChoices} />
      </div>
    </div>
  );
}

// One colour row and one size row per piece in the Call, then a size row for a robe or slippers; the sender chose the pieces.
function ClaimForm({ token, recipientName, pieces, extras, choices, setChoices }: { token: string; recipientName: string; pieces: ClaimPiece[]; extras: Extra[]; choices: Choice[]; setChoices: (c: Choice[]) => void }) {
  const [extraSizes, setExtraSizes] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [done, setDone] = useState("");
  const [sending, setSending] = useState(false);
  const alertRef = useRef<HTMLParagraphElement>(null);
  // A refused claim scrolls its reason into view, since the button can sit below the fold on phones.
  useEffect(() => {
    if (error) alertRef.current?.scrollIntoView?.({ block: "center", behavior: "smooth" });
  }, [error]);
  const choose = (i: number, change: Partial<Choice>) => setChoices(Object.assign([...choices], { [i]: { ...choices[i], ...change } }));
  const soldOutIn = (p: ClaimPiece, colour: string) => p.colours.find((c) => c.name === colour)?.soldOut ?? [];

  // Submitted by hand, not through a form action: React clears a form after its action runs, which would
  // wipe the address the receiver typed whenever a claim is refused.
  async function submit(form: FormData) {
    setSending(true);
    setError("");
    const value = (k: string) => String(form.get(k) ?? "");
    const address = { name: value("name"), line1: value("line1"), line2: value("line2"), city: value("city"), state: value("state"), zip: value("zip") };
    const result = await claimCall(token, { colorways: choices.map((c) => c.colour), sizes: choices.map((c) => c.size), extras: extraSizes, address });
    setSending(false);
    if (result.ok) setDone(`It's yours. We'll send it to ${address.city.trim()}, ${address.state}.`);
    else setError(result.message);
  }

  if (done) return <p role="status" className="font-serif text-3xl md:mt-10">{done}</p>;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void submit(new FormData(e.currentTarget));
      }}
      className="grid gap-6 md:mt-10"
    >
      {pieces.map((p, i) => {
        const { colour, size } = choices[i];
        const gone = soldOutIn(p, colour);
        const name = pieces.length === 1 ? "" : `${p.piece}, `;
        return (
          <div key={i} className="grid gap-4">
            {pieces.length > 1 && <p className="text-base font-medium">{p.piece}</p>}
            <fieldset>
              <legend className="text-base">
                {name ? `${name}your color` : "Your color"}: <span className="text-muted">{colour || "choose one"}</span>
              </legend>
              <div className="mt-3 flex flex-wrap items-center gap-1">
                {p.colours.map((c) => (
                  <label key={c.name} className="grid size-11 place-items-center rounded-full has-checked:ring-1 has-checked:ring-pink has-focus-visible:outline-2">
                    <input
                      type="radio"
                      name={`colour-${i}`}
                      value={c.name}
                      aria-label={c.name}
                      className="sr-only"
                      checked={colour === c.name}
                      // A size sold out in the new colour is cleared, so it can't be claimed by mistake.
                      onChange={() => choose(i, { colour: c.name, size: c.soldOut.includes(size) ? "" : size })}
                    />
                    <span aria-hidden="true" className="size-8 rounded-full border-[0.5px] border-ink/15" style={{ background: c.swatch }} />
                  </label>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend className="text-base">
                {name ? `${name}your size` : "Your size"}: <span className="text-muted">{size || "choose one"}</span>
              </legend>
              <div className="mt-3 flex flex-wrap gap-2">
                {p.sizes.map((s) => {
                  const out = gone.includes(s);
                  return (
                    <label key={s} className={`${pill} ${out ? "cursor-not-allowed text-muted line-through" : "hover:border-pink"}`}>
                      <input type="radio" name={`size-${i}`} value={s} aria-label={out ? `${s}, sold out` : s} disabled={out} className="sr-only" checked={size === s} onChange={() => choose(i, { size: s })} />
                      {s}
                    </label>
                  );
                })}
              </div>
              {gone.length > 0 && <p className="mt-2 text-[15px] text-muted">Crossed out sizes are sold out in {colour}.</p>}
            </fieldset>
          </div>
        );
      })}
      {extras.map((e) => (
        <fieldset key={e.name}>
          <legend className="text-base">
            Your {e.ask}: <span className="text-muted">{extraSizes[e.name] || "choose one"}</span>
          </legend>
          <div className="mt-3 flex flex-wrap gap-2">
            {e.sizes.map((s) => (
              <label key={s} className={`${pill} hover:border-pink`}>
                <input type="radio" name={`extra-${e.name}`} value={s} aria-label={s} className="sr-only" checked={extraSizes[e.name] === s} onChange={() => setExtraSizes({ ...extraSizes, [e.name]: s })} />
                {s}
              </label>
            ))}
          </div>
        </fieldset>
      ))}
      <fieldset className="grid gap-4">
        <legend className="text-base">Where should we send it?</legend>
        <label className="grid gap-1 text-[15px]">
          Name
          <input name="name" autoComplete="name" defaultValue={recipientName} required maxLength={80} className={field} />
        </label>
        <label className="grid gap-1 text-[15px]">
          Street address
          <input name="line1" autoComplete="address-line1" required maxLength={100} className={field} />
        </label>
        <label className="grid gap-1 text-[15px]">
          Apartment, suite (optional)
          <input name="line2" autoComplete="address-line2" maxLength={100} className={field} />
        </label>
        <div className="grid gap-4 sm:grid-cols-[2fr_1fr_1fr]">
          <label className="grid gap-1 text-[15px]">
            City
            <input name="city" autoComplete="address-level2" required maxLength={60} className={field} />
          </label>
          <label className="grid gap-1 text-[15px]">
            State
            <select name="state" autoComplete="address-level1" required defaultValue="" className={field}>
              <option value="" disabled>
                Choose
              </option>
              {US_STATES.map((st) => (
                <option key={st}>{st}</option>
              ))}
            </select>
          </label>
          <label className="grid gap-1 text-[15px]">
            ZIP code
            <input name="zip" autoComplete="postal-code" inputMode="numeric" required maxLength={10} pattern="\d{5}(-\d{4})?" title="5 digit ZIP code, like 10001" className={field} />
          </label>
        </div>
      </fieldset>
      <p ref={alertRef} role="alert" className="bg-blush px-4 py-3 text-base text-rose-deep empty:hidden">
        {error}
      </p>
      <button type="submit" disabled={sending} className="cta cta-primary w-full sm:w-auto">
        {sending ? "Claiming…" : "Claim my gift"}
      </button>
    </form>
  );
}
