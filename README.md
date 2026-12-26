# OTP verify animation

A six-digit code input for React. While the code is verified, the boxes lift off, spin into a single core, then show success or failure.

## Run the demo

    npm install
    npm run dev

The demo accepts `123456`. It has no backend.

## Use it

Copy `src/OtpInput/` into your project. It needs React and Tailwind CSS v4, with `primary-500` defined (see `src/index.css`).

| Prop | Purpose |
| --- | --- |
| `value`, `onChange` | Controlled code value |
| `onComplete(code)` | Called when the last digit is entered |
| `stage` | `idle`, `verifying`, `success` or `error` |
| `error` | Shakes the boxes and focuses the first one |
| `length` | Number of digits (default 6) |
| `disabled` | Set while `stage` is not `idle` |

## Features

- Paste and SMS autofill
- Keyboard navigation
- Reduced-motion support
- No animation library

The animation takes about 2.7 s (`--otp-run`). If you change it, change `MIN_RUN_MS` too.
