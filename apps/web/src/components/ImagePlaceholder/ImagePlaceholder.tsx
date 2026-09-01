import { ImageIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ImagePlaceholderProps {
  /** Short description of the photo that will eventually fill this slot. */
  label?: string;
  className?: string;
}

/** Neutral slot reserved for photography that has not been supplied yet. */
export function ImagePlaceholder({ label, className }: ImagePlaceholderProps) {
  return (
    <div
      role="img"
      aria-label={label ?? 'Image placeholder'}
      className={cn(
        'flex flex-col items-center justify-center gap-2.5 overflow-hidden bg-muted text-muted-foreground',
        className,
      )}
    >
      <ImageIcon className="h-6 w-6 opacity-50" aria-hidden />
      {label && (
        <span className="max-w-[85%] text-center text-xs font-medium tracking-wide opacity-60">
          {label}
        </span>
      )}
    </div>
  );
}

export default ImagePlaceholder;
