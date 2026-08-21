import Link from 'next/link';
import React from 'react';

interface ButtonProps {
  variant?: 'rust' | 'outlined-dark' | 'outlined-linen';
  href?: string;
  onClick?: () => void;
  children: React.ReactNode;
  className?: string;
  type?: 'button' | 'submit' | 'reset';
  style?: React.CSSProperties;
}

export default function Button({
  variant = 'outlined-dark',
  href,
  onClick,
  children,
  className,
  type = 'button',
  style,
}: ButtonProps) {
  const variantClass = `btn-${variant}`;
  const classes = `btn ${variantClass} ${className || ''}`;

  if (href) {
    return (
      <Link href={href} className={classes} style={style}>
        {children}
      </Link>
    );
  }

  return (
    <button type={type} className={classes} onClick={onClick} style={style}>
      {children}
    </button>
  );
}
