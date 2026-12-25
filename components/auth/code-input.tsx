"use client"

import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp"

/** The 6 digits from an authenticator app. */
export function CodeInput({
  value,
  onChange,
  onComplete,
  disabled,
}: {
  value: string
  onChange: (value: string) => void
  onComplete?: (value: string) => void
  disabled?: boolean
}) {
  return (
    <InputOTP
      autoFocus
      maxLength={6}
      pattern="^[0-9]*$"
      aria-label="6-digit code"
      autoComplete="one-time-code"
      value={value}
      onChange={onChange}
      onComplete={onComplete}
      disabled={disabled}
    >
      <InputOTPGroup className="w-full">
        {[0, 1, 2, 3, 4, 5].map((index) => (
          <InputOTPSlot
            key={index}
            index={index}
            className="h-12 flex-1 font-mono text-lg"
          />
        ))}
      </InputOTPGroup>
    </InputOTP>
  )
}
