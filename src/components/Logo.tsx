import React from 'react';

export const Logo: React.FC<{ size?: number; className?: string }> = ({ size = 28, className = '' }) => (
  <img
    src="/brand/pvs-symbol-160.webp"
    width={size}
    height={size}
    alt=""
    aria-hidden="true"
    className={`shrink-0 select-none ${className}`}
    draggable={false}
  />
);
