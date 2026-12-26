import React, { useEffect, useLayoutEffect, useRef } from "react";
import "./otpAnimation.css";

/**
 * One-time-code input: `length` separate boxes that behave like a single field.
 *  - typing advances, Backspace steps back, arrow keys / Home / End move around
 *  - paste (or an SMS autofill from the keyboard / browser) fills every box at once
 *  - `onComplete(code)` fires as soon as the last digit is in
 *  - `error` shakes the boxes and puts the cursor back on the first one
 *  - `stage` plays the verify animation (see otpAnimation.css):
 *      "idle" (default) | "verifying" | "success" | "error"
 *    While it is not "idle" the parent should also pass `disabled`.
 * Always laid out left-to-right, even inside the RTL panel, so digits read in the order they were sent.
 */
const RING_FACTOR = 0.85; // hexagon radius = box width x this, kept between RING_MIN and RING_MAX px
const RING_MIN = 28;
const RING_MAX = 46;

// sparks that fly out of the centre when the code is accepted (computed once)
const SPARK_COLORS = ["#34d399", "#2dd4bf", "#ffffff", "#fbbf24"];
const SPARKS = Array.from({ length: 18 }, (_, k) => {
  const angle = ((k * 20 + (k % 2 ? 7 : 0)) * Math.PI) / 180;
  const dist = 58 + (k % 3) * 20;
  return {
    "--sx2": `${(Math.cos(angle) * dist).toFixed(1)}px`,
    "--sy2": `${(Math.sin(angle) * dist * 0.8).toFixed(1)}px`,
    "--sc": SPARK_COLORS[k % SPARK_COLORS.length],
    "--sw": `${(k % 4) * 45 + 60}ms`,
  };
});

export default function OtpInput({ value = "", onChange, onComplete, length = 6, disabled = false, error = false, autoFocus = false, label = "Verification code", id = "otp", stage = "idle" }) {
  const refs = useRef([]);
  const rowRef = useRef(null);
  const stageRef = useRef(null);
  const digits = Array.from({ length }, (_, i) => value[i] || "");

  const focusAt = (i) => {
    const el = refs.current[Math.max(0, Math.min(length - 1, i))];
    if (el) (el.focus(), el.select());
  };

  // wrong code: shake (CSS) and start over from the first box
  useEffect(() => {
    if (error) focusAt(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [error]);

  // verify animation: measure where every box sits so CSS can send it to its spot on the hexagon and then into the centre
  useLayoutEffect(() => {
    if (stage !== "verifying" || !rowRef.current) return;
    const row = rowRef.current.getBoundingClientRect();
    const cx = row.left + row.width / 2;
    const first = refs.current.find(Boolean);
    const width = first ? first.getBoundingClientRect().width : 52;
    const radius = Math.max(RING_MIN, Math.min(RING_MAX, width * RING_FACTOR));
    stageRef.current?.style.setProperty("--R", `${radius.toFixed(1)}px`);
    refs.current.forEach((el, i) => {
      if (!el) return;
      const r = el.getBoundingClientRect();
      const slot = r.left + r.width / 2 - cx; // box centre relative to the row centre
      const angle = ((-90 + (360 / length) * i) * Math.PI) / 180;
      el.style.setProperty("--sx", `${slot.toFixed(1)}px`);
      el.style.setProperty("--hx", `${(radius * Math.cos(angle)).toFixed(1)}px`);
      el.style.setProperty("--hy", `${(radius * Math.sin(angle)).toFixed(1)}px`);
      el.style.setProperty("--k", i % 2 ? "-1" : "1");
      el.style.setProperty("--i", String(i));
    });
  }, [stage, length]);

  const commit = (next, focusIndex) => {
    const clean = next.slice(0, length);
    onChange?.(clean);
    if (clean.length === length) onComplete?.(clean);
    if (focusIndex !== undefined) focusAt(focusIndex);
  };

  // write `incoming` (1..n digits) from box `start`; the value stays gap-free, so typing in a later empty box
  // simply fills the next free one
  const put = (start, incoming) => {
    const chars = incoming.replace(/\D/g, "");
    if (!chars) return;
    const at = Math.min(start, value.length);
    const next = (value.slice(0, at) + chars + value.slice(at + chars.length)).slice(0, length);
    commit(next, Math.min(at + chars.length, length - 1));
  };

  const removeAt = (i) => value.slice(0, i) + value.slice(i + 1);

  const onKeyDown = (i) => (e) => {
    if (e.key === "Backspace") {
      e.preventDefault();
      if (digits[i]) commit(removeAt(i), i);
      else if (i > 0) commit(removeAt(i - 1), i - 1);
    } else if (e.key === "Delete") {
      e.preventDefault();
      commit(removeAt(i), i);
    } else if (e.key === "ArrowLeft") (e.preventDefault(), focusAt(i - 1));
    else if (e.key === "ArrowRight") (e.preventDefault(), focusAt(i + 1));
    else if (e.key === "Home") (e.preventDefault(), focusAt(0));
    else if (e.key === "End") (e.preventDefault(), focusAt(length - 1));
  };

  const onInput = (i) => (e) => put(i, e.target.value);
  const onPaste = (i) => (e) => {
    e.preventDefault();
    put(i, e.clipboardData.getData("text"));
  };

  const playing = stage !== "idle";

  return (
    <div ref={stageRef} className="otp-stage" data-stage={stage}>
      <div className="otp-arena">
        {playing && <div className="otp-aura" aria-hidden="true" />}
        {playing && <div className="otp-orbit" aria-hidden="true" />}

        <div ref={rowRef} role="group" aria-label={label} dir="ltr" className={`otp-row flex items-center justify-between gap-1.5 sm:gap-2 ${error ? "otp-shake" : ""}`}>
          {digits.map((d, i) => (
            <input
              key={i}
              ref={(el) => (refs.current[i] = el)}
              id={i === 0 ? id : `${id}-${i}`}
              value={d}
              onChange={onInput(i)}
              onKeyDown={onKeyDown(i)}
              onPaste={onPaste(i)}
              onFocus={(e) => e.target.select()}
              disabled={disabled}
              autoFocus={autoFocus && i === 0}
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={i === 0 ? length : 1} // box 1 accepts a whole code (SMS autofill), the rest one digit
              autoComplete={i === 0 ? "one-time-code" : "off"}
              aria-label={`${label}, digit ${i + 1} of ${length}`}
              aria-invalid={error || undefined}
              style={{ "--i": i }}
              className={`otp-box ${error ? "otp-return" : d ? "otp-pop" : ""} h-14 w-full min-w-0 max-w-[3.25rem] flex-1 rounded-lg border bg-white text-center text-2xl font-semibold text-gray-900 caret-primary-500 shadow-sm outline-none transition focus:-translate-y-0.5 focus:border-primary-500 focus:ring-4 focus:ring-primary-500/25 disabled:cursor-not-allowed disabled:opacity-60 ${
                error ? "border-red-500 ring-4 ring-red-500/20" : d ? "border-primary-500/70 bg-primary-500/5" : "border-gray-300"
              }`}
            />
          ))}
        </div>

        {playing && (
          <div className="otp-core" aria-hidden="true">
            <span className="otp-core-spin" />
            <span className="otp-core-flash" />
            <span className="otp-core-shock" />
            <span className="otp-core-box">
              <span className="otp-core-dot" />
              <svg className="otp-core-check" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7" /></svg>
              <svg className="otp-core-x" viewBox="0 0 24 24"><path d="M7 7l10 10M17 7L7 17" /></svg>
            </span>
            {stage === "success" && SPARKS.map((st, k) => <span key={k} className="otp-spark" style={st} />)}
          </div>
        )}
      </div>
    </div>
  );
}
