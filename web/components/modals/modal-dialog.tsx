'use client';

import React, { useEffect, useRef } from 'react';

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'area[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  'iframe',
  'details > summary:first-of-type',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (el) => !el.hasAttribute('disabled') && el.getAttribute('aria-hidden') !== 'true' && el.offsetParent !== null
  );
}

export type ModalDialogProps = {
  open: boolean;
  onClose: () => void;
  canClose?: boolean;
  labelledBy?: string;
  label?: string;
  initialFocusRef?: React.RefObject<HTMLElement | null>;
  backdropClassName?: string;
  panelClassName?: string;
  as?: 'div' | 'aside';
  children: React.ReactNode;
};

/**
 * Shared accessible modal/drawer shell providing:
 * - role="dialog" + aria-modal="true" + accessible name (aria-labelledby / aria-label)
 * - Focus containment (Tab / Shift+Tab trapping inside the dialog)
 * - Escape key closing (respecting canClose)
 * - Automatic focus restoration to the trigger element on close
 */
export function ModalDialog({
  open,
  onClose,
  canClose = true,
  labelledBy,
  label,
  initialFocusRef,
  backdropClassName = 'fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm',
  panelClassName = '',
  as = 'div',
  children,
}: ModalDialogProps) {
  const panelRef = useRef<HTMLDivElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  const canCloseRef = useRef(canClose);

  onCloseRef.current = onClose;
  canCloseRef.current = canClose;

  useEffect(() => {
    if (!open) return;

    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const rafId = requestAnimationFrame(() => {
      const panel = panelRef.current;
      if (!panel) return;
      const target = initialFocusRef?.current ?? getFocusableElements(panel)[0] ?? panel;
      target.focus({ preventScroll: true });
    });

    function handleKeyDown(e: KeyboardEvent) {
      const panel = panelRef.current;
      if (!panel) return;

      if (e.key === 'Escape') {
        if (canCloseRef.current) {
          e.preventDefault();
          e.stopPropagation();
          onCloseRef.current();
        }
        return;
      }

      if (e.key !== 'Tab') return;

      const focusables = getFocusableElements(panel);
      if (focusables.length === 0) {
        e.preventDefault();
        panel.focus({ preventScroll: true });
        return;
      }

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement as HTMLElement | null;

      if (!active || !panel.contains(active)) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      } else if (e.shiftKey && (active === first || active === panel)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    }

    document.addEventListener('keydown', handleKeyDown, true);

    return () => {
      cancelAnimationFrame(rafId);
      document.removeEventListener('keydown', handleKeyDown, true);
      const prev = previousFocusRef.current;
      if (prev && prev.isConnected) {
        requestAnimationFrame(() => {
          // Do not steal focus if another dialog immediately opened (e.g. Brief -> Resume)
          if (!document.querySelector('[role="dialog"][aria-modal="true"]') && prev.isConnected) {
            prev.focus({ preventScroll: true });
          }
        });
      }
    };
  }, [open, initialFocusRef]);

  if (!open) return null;

  const PanelTag = as;

  return (
    <div
      className={backdropClassName}
      onClick={(e) => {
        if (e.target === e.currentTarget && canClose) {
          onClose();
        }
      }}
    >
      <PanelTag
        ref={panelRef as React.RefObject<HTMLDivElement>}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        aria-label={labelledBy ? undefined : label}
        tabIndex={-1}
        className={`outline-none overscroll-contain ${panelClassName}`}
      >
        {children}
      </PanelTag>
    </div>
  );
}
