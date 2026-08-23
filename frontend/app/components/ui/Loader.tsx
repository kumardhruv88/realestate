import React from "react"

interface LoaderProps {
  message?: string
  fullPage?: boolean
}

export function Loader({ message = "Loading...", fullPage = false }: LoaderProps) {
  const content = (
    <div className="flex flex-col items-center justify-center space-y-6">
      <div className="flex items-center justify-center space-x-2 h-12">
        {[1, 2, 3, 4, 5].map((i) => (
          <div
            key={i}
            className="w-1 bg-[var(--accent-rust)] animate-waveform"
            style={{
              height: "100%",
              animationDelay: `${i * 0.15}s`,
              animationDuration: "1.2s",
              animationIterationCount: "infinite",
              animationTimingFunction: "ease-in-out",
            }}
          />
        ))}
      </div>
      <div className="flex flex-col items-center space-y-2">
        <span className="font-playfair text-2xl tracking-wide text-[var(--text-primary)]">
          Elena.
        </span>
        <span className="font-inter text-sm italic text-[var(--text-muted)]">
          {message}
        </span>
      </div>
    </div>
  )

  if (fullPage) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#fdfbf7]">
        {content}
      </div>
    )
  }

  return (
    <div className="flex items-center justify-center w-full h-[200px]">
      {content}
    </div>
  )
}
