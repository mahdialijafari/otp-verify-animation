import { useState } from "react";
import OtpInput from "./OtpInput";

const DEMO_CODE = "123456";
const MIN_RUN_MS = 2950; // a little more than --otp-run in otpAnimation.css
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export default function Demo() {
  const [code, setCode] = useState("");
  const [stage, setStage] = useState("idle");
  const [error, setError] = useState(false);

  const verify = async (value) => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setStage("verifying");
    await sleep(reduced ? 300 : MIN_RUN_MS); // replace with your API call
    if (value === DEMO_CODE) {
      setStage("success");
      await sleep(2500);
      setStage("idle");
      setCode("");
      return;
    }
    setStage("error");
    await sleep(850);
    setStage("idle");
    setCode("");
    setError(true);
    setTimeout(() => setError(false), 600);
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-950 p-4">
      <div className="w-full max-w-sm rounded-xl bg-white p-6">
        <h1 className="text-lg font-bold text-gray-900">Verification code</h1>
        <p className="mb-4 text-sm text-gray-500">Demo code: {DEMO_CODE}. Any other code fails.</p>
        <OtpInput value={code} onChange={setCode} onComplete={verify} stage={stage} error={error} disabled={stage !== "idle"} autoFocus />
      </div>
    </main>
  );
}
