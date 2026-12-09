"use client";

import Image from "next/image";
import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { useLivePrices } from "@/lib/bag";
import { callsOpen, formatPrice, tiers } from "@/lib/content";
import { products, stockKey } from "@/lib/products";
import { startCall } from "@/lib/send-call";
import { startBoxCheckout } from "@/lib/checkout";

const field = "h-12 w-full border border-ink/40 bg-white/80 px-4 text-base text-ink focus:border-ink";
const pill = "cursor-pointer rounded-full border-[0.5px] border-ink/25 px-4 py-2.5 text-base transition-colors hover:border-pink has-checked:border-pink has-checked:bg-blush has-focus-visible:outline-2 has-disabled:cursor-not-allowed has-disabled:text-muted has-disabled:line-through has-disabled:hover:border-ink/25";

// One pop-up for every gift button: step 1 picks how it arrives and the gift, step 2 who it is from and for.
// Send a Box: the sender picks every piece and pays now. Send a Call: the receiver picks later.
export function GiftButton({ label, className = "cta cta-primary", start, box: startBox, hint, way: startWay }: { label: string; className?: string; start?: { slug: string; colorway: string }; box?: string; hint?: string; way?: "box" | "call" }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  const host = useSyncExternalStore(() => () => {}, () => document.body, () => null);
  const prices = useLivePrices();
  const priced = products.filter((p) => p.slug in prices);
  const pieces = priced.length ? priced : products;

  const [step, setStep] = useState<1 | 2>(1);
  const [way, setWay] = useState<"box" | "call">(startWay === "box" || !callsOpen() ? "box" : "call");
  type Slot = { slug: string; colorway: string; size: string };
  const [slots, setSlots] = useState<Slot[]>(start ? [{ slug: start.slug, colorway: start.colorway, size: "" }] : []);
  // Nothing is chosen for the shopper; Send as a gift on a product page starts on that piece and colour, a box's own button on that box.
  const [tier, setTier] = useState(startBox ?? "");
  const [slug, setSlug] = useState(start?.slug ?? "");
  const piece = products.find((p) => p.slug === slug);
  const [colorway, setColorway] = useState(start && products.find((p) => p.slug === start.slug)?.colorways.some((c) => c.name === start.colorway && !c.comingSoon) ? start.colorway : "");
  const colour = piece?.colorways.find((c) => c.name === colorway && !c.comingSoon);
  const box = tiers.find((t) => t.name === tier);
  // A Box shows the box it sends; a Call shows the chosen piece once it has one, the box until then.
  const piecePhoto = way === "call" ? (colour?.gallery?.[0]?.src ?? colour?.images[0]) : undefined;
  const photo = piecePhoto ?? box?.photo;
  const photoAlt = piecePhoto ? `${piece?.name} in ${colorway}` : (box?.alt ?? "");
  const chosen = Array.from({ length: way === "box" ? (box?.pieces ?? 1) : 0 }, (_, i) => slots[i] ?? { slug: "", colorway: "", size: "" });
  const slotPiece = (s: Slot) => pieces.find((p) => p.slug === s.slug);
  const [soldOut, setSoldOut] = useState<Record<string, unknown>>({});
  const isOut = (s: Slot, size: string) => {
    const keys = soldOut[s.slug];
    return Array.isArray(keys) && keys.includes(stockKey(s.colorway, size));
  };
  const gone = chosen.find((s) => s.size && isOut(s, s.size));
  const setSlot = (i: number, s: Slot) => setSlots(Object.assign([...chosen], { [i]: s }));
  const ready =
    way === "box"
      ? Boolean(box) && chosen.every((s) => slotPiece(s)?.colorways.some((c) => c.name === s.colorway && !c.comingSoon) && slotPiece(s)?.sizes.includes(s.size) && !isOut(s, s.size))
      : Boolean(tier && pieces.some((p) => p.slug === slug) && colour);
  const [details, setDetails] = useState({ senderName: "", senderEmail: "", recipientName: "", recipientEmail: "", note: "" });
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  // The receiver's name once a Call is saved; shown on the page after the pop-up closes.
  const [saved, setSaved] = useState("");
  useEffect(() => {
    if (!saved) return;
    const timer = setTimeout(() => setSaved(""), 8000);
    return () => clearTimeout(timer);
  }, [saved]);
  // The pop-up's contents are built on first open, so pages do not carry the tiers and pieces in their HTML.
  const [opened, setOpened] = useState(false);
  const set = (k: keyof typeof details) => (e: { target: { value: string } }) => setDetails({ ...details, [k]: e.target.value });

  async function send() {
    setSending(true);
    if (way === "box") {
      const result = await startBoxCheckout({ tier, pieces: chosen, senderName: details.senderName, recipientName: details.recipientName, note: details.note });
      setSending(false);
      if (result.ok) window.location.assign(result.url);
      else setError(result.message);
      return;
    }
    const result = await startCall({ tier, slug, colorway, ...details });
    setSending(false);
    if (!result.ok) return setError(result.message);
    setSaved(details.recipientName);
    setError("");
    setDetails({ senderName: "", senderEmail: "", recipientName: "", recipientEmail: "", note: "" });
    setStep(1);
    dialog.current?.close();
  }

  const input = (k: keyof typeof details, text: string, type = "text", max = 40) => (
    <label className="grid gap-1 text-[15px]">
      {text}
      <input type={type} required maxLength={max} value={details[k]} onChange={set(k)} className={field} />
    </label>
  );

  return (
    <>
      <button type="button" aria-haspopup="dialog" onClick={() => {
          fetch("/api/stock")
            .then((res) => (res.ok ? res.json() : {}))
            .then((body: unknown) => setSoldOut(body && typeof body === "object" ? (body as Record<string, unknown>) : {}))
            .catch(() => {});
          setOpened(true);
          dialog.current?.showModal();
        }} className={className}>
        {label}
        {hint && <span className="sr-only">{hint}</span>}
      </button>
      {host &&
        createPortal(
          <dialog ref={dialog} aria-labelledby={title} onClick={(e) => e.target === dialog.current && dialog.current?.close()} className="m-auto max-h-[92svh] w-[min(40rem,calc(100%-2rem))] bg-cream p-0 text-ink backdrop:bg-ink/50">
            {opened && <div className="p-6 md:p-10">
              <div className="flex items-start justify-between gap-6">
                <div>
                  <p className="label text-rose-deep">Step {step} of 2</p>
                  <h2 id={title} className="mt-2 text-3xl md:text-4xl">
                    Choose their gift
                  </h2>
                </div>
                <button type="button" aria-label="Close" onClick={() => dialog.current?.close()} className="grid size-11 place-items-center">
                  <svg aria-hidden="true" width="24" height="24" viewBox="0 0 28 28" stroke="currentColor" strokeWidth="1.25">
                    <path d="M7 7l14 14M21 7L7 21" />
                  </svg>
                </button>
              </div>

              {step === 1 ? (
                <div className="mt-6 grid gap-6 sm:grid-cols-[9rem_1fr]">
                  <div className="relative aspect-[3/4] overflow-hidden bg-stone max-sm:hidden">
                    {photo && <Image src={photo} alt={photoAlt} fill sizes="9rem" className="object-cover" />}
                  </div>
                  <div className="grid gap-5">
                    <div role="radiogroup" aria-label="How should it arrive?" className="grid gap-2">
                      {([["box", "Send a Box", "You choose their pieces, sizes and colours, and enter their address. We ship straight to them."], ["call", "Send a Call", "They choose their own size, colour and address from a private link."]] as const).map(([w, name, line]) => (
                        <label key={w} className="flex cursor-pointer items-start justify-between gap-4 border-[0.5px] border-ink/20 px-4 py-3 has-checked:border-pink has-checked:bg-blush has-disabled:cursor-not-allowed has-disabled:opacity-60 has-focus-visible:outline-2">
                          <input type="radio" name={`${title}-way`} aria-label={name} className="sr-only" disabled={w === "call" && !callsOpen()} checked={way === w} onChange={() => (w === "box" || callsOpen()) && setWay(w)} />
                          <span>
                            <span className="block text-base">{name}</span>
                            <span className="block text-[15px] text-muted">{line}</span>
                          </span>
                          {w === "call" && !callsOpen() && <span className="label shrink-0 text-rose-deep">Coming soon</span>}
                        </label>
                      ))}
                    </div>
                    <div role="radiogroup" aria-label={way === "box" ? "Choose a box" : "Choose a Call"} className="grid gap-2">
                      {tiers.map((t) => (
                        <label key={t.name} className="flex cursor-pointer items-center justify-between gap-4 border-[0.5px] border-ink/20 px-4 py-3 has-checked:border-pink has-checked:bg-blush has-focus-visible:outline-2">
                          <input type="radio" name={`${title}-tier`} aria-label={t.name} className="sr-only" checked={tier === t.name} onChange={() => setTier(t.name)} />
                          <span className="text-base">{t.name}</span>
                          <span className="text-[15px] font-medium">{formatPrice(prices[t.handle] ?? t.priceCents)}</span>
                        </label>
                      ))}
                    </div>
                    {way === "box" &&
                      chosen.map((s, i) => {
                        const p = slotPiece(s);
                        const n = `Piece ${i + 1}`;
                        return (
                          <div key={n} className="grid gap-2 border-t-[0.5px] border-ink/15 pt-4">
                            <p className="text-[15px] font-medium">{n}</p>
                            <div role="radiogroup" aria-label={`${n}: choose a piece`} className="flex flex-wrap gap-2">
                              {pieces.map((q) => (
                                <label key={q.slug} className={pill}>
                                  <input type="radio" name={`${title}-${i}-piece`} aria-label={q.name} className="sr-only" checked={s.slug === q.slug} onChange={() => setSlot(i, { slug: q.slug, colorway: "", size: "" })} />
                                  {q.name}
                                </label>
                              ))}
                            </div>
                            {p && (
                              <>
                                <div role="radiogroup" aria-label={`${n}: choose a colour`} className="flex flex-wrap items-center gap-1">
                                  {p.colorways.filter((c) => !c.comingSoon).map((c) => (
                                    <label key={c.name} className="grid size-11 cursor-pointer place-items-center rounded-full has-checked:ring-1 has-checked:ring-pink has-focus-visible:outline-2">
                                      <input type="radio" name={`${title}-${i}-colour`} aria-label={c.name} className="sr-only" checked={s.colorway === c.name} onChange={() => setSlot(i, { ...s, colorway: c.name })} />
                                      <span aria-hidden="true" className="size-8 rounded-full border-[0.5px] border-ink/15" style={{ background: c.swatch ?? c.hex }} />
                                    </label>
                                  ))}
                                  <span className="ml-2 text-[15px] text-muted">{s.colorway || "Choose a colour"}</span>
                                </div>
                                <div role="radiogroup" aria-label={`${n}: choose a size`} className="flex flex-wrap gap-2">
                                  {p.sizes.map((z) => (
                                    <label key={z} className={pill}>
                                      <input type="radio" name={`${title}-${i}-size`} aria-label={isOut(s, z) ? `${z}, sold out` : z} disabled={isOut(s, z)} className="sr-only" checked={s.size === z && !isOut(s, z)} onChange={() => setSlot(i, { ...s, size: z })} />
                                      {z}
                                    </label>
                                  ))}
                                </div>
                              </>
                            )}
                          </div>
                        );
                      })}
                    {way === "call" && (
                    <div role="radiogroup" aria-label="Choose a piece" className="flex flex-wrap gap-2">
                      {pieces.map((p) => (
                        <label key={p.slug} className={pill}>
                          <input type="radio" name={`${title}-piece`} aria-label={p.name} className="sr-only" checked={slug === p.slug} onChange={() => {
                            setSlug(p.slug);
                            setColorway("");
                          }} />
                          {p.name}
                        </label>
                      ))}
                    </div>
                    )}
                    {way === "call" && piece && (
                    <div role="radiogroup" aria-label="Choose a colour" className="flex flex-wrap items-center gap-1">
                      <span className="mr-2 text-[15px]">
                        Colour: <span className="text-muted">{colorway || "choose one"}</span>
                      </span>
                      {piece.colorways.filter((c) => !c.comingSoon).map((c) => (
                        <label key={c.name} className="grid size-11 cursor-pointer place-items-center rounded-full has-checked:ring-1 has-checked:ring-pink has-focus-visible:outline-2">
                          <input type="radio" name={`${title}-colour`} aria-label={c.name} className="sr-only" checked={colorway === c.name} onChange={() => setColorway(c.name)} />
                          <span aria-hidden="true" className="size-8 rounded-full border-[0.5px] border-ink/15" style={{ background: c.swatch ?? c.hex }} />
                        </label>
                      ))}
                    </div>
                    )}
                    <div className="grid gap-2 sm:justify-self-start">
                      <button type="button" aria-disabled={!ready} aria-describedby={ready ? undefined : `${title}-missing`} onClick={() => ready && setStep(2)} className="cta cta-primary w-full aria-disabled:cursor-not-allowed aria-disabled:opacity-40 sm:w-auto">
                        Next
                      </button>
                      <p role="status" className="text-[15px] text-rose-deep">
                        {gone && `${gone.size} is sold out in ${gone.colorway}. Choose another size.`}
                      </p>
                      {!ready && (
                        <p id={`${title}-missing`} className="text-[15px] text-muted">
                          {way === "box" ? "Choose a box, then a piece, colour and size for each." : "Choose a Call, a piece and a colour."}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (way === "box" || callsOpen()) void send();
                  }}
                  className="mt-6 grid gap-4"
                >
                  <p className="text-[15px] text-muted">
                    {way === "box" ? `${tier}: ${chosen.map((c) => `${slotPiece(c)?.name} in ${c.colorway}, ${c.size}`).join("; ")}` : `${tier}, ${piece?.name} in ${colorway}`}
                  </p>
                  <div className="grid gap-4 sm:grid-cols-2">
                    {input("senderName", "Your name")}
                    {way === "call" && input("senderEmail", "Your email", "email", 254)}
                    {input("recipientName", "Their first name")}
                    {way === "call" && input("recipientEmail", "Their email", "email", 254)}
                  </div>
                  <label className="grid gap-1 text-[15px]">
                    Your note
                    <textarea required maxLength={300} rows={3} value={details.note} onChange={set("note")} aria-describedby={`${title}-count`} className="w-full border border-ink/40 bg-white/80 p-4 text-base text-ink focus:border-ink" />
                  </label>
                  <span id={`${title}-count`} className="-mt-2 text-right text-[14px] text-muted">
                    {details.note.length} of 300
                  </span>
                  {way === "box" && <p className="text-[15px] text-muted">You&apos;ll enter their address at checkout.</p>}
                  {way === "call" && !callsOpen() && <p className="bg-blush px-4 py-3 text-[15px] text-rose-deep">Send a Call opens soon. You can look through the form, but nothing is sent yet.</p>}
                  {error && (
                    <p role="alert" className="bg-blush px-4 py-3 text-base text-rose-deep">
                      {error}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-3">
                    <button type="button" onClick={() => setStep(1)} className="cta">
                      Back
                    </button>
                    <button type="submit" disabled={sending || (way === "call" && !callsOpen())} className="cta cta-primary disabled:cursor-not-allowed disabled:opacity-40">
                      {sending ? (way === "box" ? "Opening checkout…" : "Saving…") : way === "box" ? "Continue to checkout" : callsOpen() ? "Continue" : "Opens soon"}
                    </button>
                  </div>
                </form>
              )}
            </div>}
          </dialog>,
          host,
        )}
      {host &&
        createPortal(
          <div role="status" className="fixed inset-x-4 bottom-4 z-50 mx-auto max-w-md">
            {saved && (
              <div className="flex items-start justify-between gap-4 bg-blush px-5 py-4 text-ink shadow-lg">
                <p>
                  <span className="block text-base font-medium">Your Call to {saved} is saved.</span>
                  <span className="block text-[15px] text-muted">Checkout for Calls opens soon.</span>
                </p>
                <button type="button" aria-label="Dismiss" onClick={() => setSaved("")} className="-mt-2 -mr-2 grid size-11 shrink-0 place-items-center">
                  <svg aria-hidden="true" width="20" height="20" viewBox="0 0 28 28" stroke="currentColor" strokeWidth="1.25">
                    <path d="M7 7l14 14M21 7L7 21" />
                  </svg>
                </button>
              </div>
            )}
          </div>,
          host,
        )}
    </>
  );
}
