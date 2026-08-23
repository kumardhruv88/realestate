import React, { ReactNode } from "react"
import Link from "next/link"

interface EmptyStateProps {
  title: string
  subtitle: string
  action?: ReactNode
}

export function EmptyState({ title, subtitle, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center w-full py-20 px-4 text-center">
      <h3 className="font-playfair text-[1.5rem] text-[var(--text-primary)] mb-3">
        {title}
      </h3>
      <p className="font-inter text-[var(--text-muted)] mb-8 max-w-md">
        {subtitle}
      </p>
      {action ? (
        action
      ) : (
        <div className="flex flex-col items-center space-y-3">
          <p className="font-inter text-sm text-[var(--text-muted)]">
            Try adjusting your filters
          </p>
          <span className="text-[var(--text-muted)] text-sm">or</span>
          <Link 
            href="/agent"
            className="font-inter text-sm font-medium text-[var(--accent-rust)] hover:underline transition-all"
          >
            Ask Elena to find properties &rarr;
          </Link>
        </div>
      )}
    </div>
  )
}
