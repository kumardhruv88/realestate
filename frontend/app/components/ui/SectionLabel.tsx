'use client';

interface SectionLabelProps {
  sectionNumber: string;
  leftLabel: string;
  rightLabel?: string;
  darkMode?: boolean;
}

export default function SectionLabel({
  sectionNumber,
  leftLabel,
  rightLabel,
  darkMode = false,
}: SectionLabelProps) {
  const color = darkMode ? 'rgba(255,255,255,0.35)' : 'var(--text-muted)';

  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '3rem',
      }}
    >
      <span className="section-label" style={{ color }}>
        § {sectionNumber} / {leftLabel}
      </span>
      {rightLabel && (
        <span className="section-label" style={{ color }}>
          {rightLabel}
        </span>
      )}
    </div>
  );
}
