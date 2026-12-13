interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const IMG_CLASSES = {
  sm: 'h-7 sm:h-8 w-auto',
  md: 'h-8 sm:h-9 w-auto',
  lg: 'h-12 sm:h-14 w-auto',
} as const;

export function BrandLogo({ size = 'md', className = '' }: BrandLogoProps) {
  return (
    <img
      src="/careerly-logo.png"
      alt="CAREERLY-AI"
      className={`${IMG_CLASSES[size]} object-contain select-none shrink-0 ${className}`}
    />
  );
}
