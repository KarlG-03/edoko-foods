import type { ReactNode } from 'react';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@repo/ui';

type Props = {
  title: string;
  description: string;
  onClose: () => void;
  /** Keeps a stray click outside the panel from throwing away typed text. */
  keepOpenOnOutsideClick?: boolean;
  /** Off when just viewing, so phones do not pop the keyboard open. */
  focusFirstField?: boolean;
  children: ReactNode;
};

function focusPanel(e: Event) {
  e.preventDefault();
  (e.currentTarget as HTMLElement).focus();
}

/** Side panel for one order: full width on phones, a column on larger screens. */
export function OrderSheet({
  title,
  description,
  onClose,
  keepOpenOnOutsideClick = false,
  focusFirstField = false,
  children,
}: Props) {
  return (
    <Sheet open onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        className="gap-0 outline-none data-[side=right]:w-full data-[side=right]:sm:max-w-md"
        onOpenAutoFocus={focusFirstField ? undefined : focusPanel}
        onInteractOutside={(e) => keepOpenOnOutsideClick && e.preventDefault()}
      >
        <SheetHeader className="border-b border-border pr-12">
          <SheetTitle className="text-lg font-semibold break-words">{title}</SheetTitle>
          <SheetDescription>{description}</SheetDescription>
        </SheetHeader>
        {children}
      </SheetContent>
    </Sheet>
  );
}
