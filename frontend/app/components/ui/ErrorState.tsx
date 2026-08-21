import React from "react"

interface ErrorStateProps {
  message: string
  onRetry?: () => void
}

export function ErrorState({ message, onRetry }: ErrorStateProps) {
  return (
    <div className="flex flex-col items-center justify-center w-full py-16 px-4 text-center">
      <h3 className="font-playfair text-[1.2rem] text-[var(--text-muted)] mb-2">
        Something went wrong.
      </h3>
      <p className="font-inter text-sm text-[var(--text-muted)] mb-6 max-w-md">
        {message}
      </p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="font-inter text-sm font-medium text-[var(--accent-rust)] hover:underline transition-all"
        >
          Try again &rarr;
        </button>
      )}
    </div>
  )
}
