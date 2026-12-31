import React, { useState } from 'react';

interface SchoolLogoProps {
  className?: string;
}

export const SchoolLogo: React.FC<SchoolLogoProps> = ({ className = 'w-10 h-10' }) => {
  const [src, setSrc] = useState('/logo.png');

  return (
    <img
      src={src}
      alt="Logo SDIT Qurratu A'yun"
      onError={() => {
        if (src !== '/icon.svg') {
          setSrc('/icon.svg');
        }
      }}
      className={`object-contain rounded-xl bg-white/95 p-0.5 shadow-xs ${className}`}
    />
  );
};
