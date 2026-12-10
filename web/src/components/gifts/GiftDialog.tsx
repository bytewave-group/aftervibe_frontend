"use client";

import { usePresence } from "@/components/ui/usePresence";
import { useEffect, useId, type ReactNode } from "react";

export function GiftDialog({
  open,
  title,
  children,
  footer,
  onClose,
}: {
  open: boolean;
  title: string;
  children: ReactNode;
  footer: ReactNode;
  onClose: () => void;
}) {
  const titleId = useId();
  const { mounted, exiting } = usePresence(open);

  useEffect(() => {
    if (!mounted || exiting) {
      return;
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [onClose, mounted, exiting]);

  if (!mounted) {
    return null;
  }

  return (
    <div
      className={`anim-backdrop fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-[31px] ${exiting ? "is-exit" : ""}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={onClose}
    >
      <div
        className={`anim-sheet w-full max-w-[378px] overflow-hidden rounded-[10px] px-[11px] pt-[29px] pb-[12px] ${exiting ? "is-exit" : ""}`}
        style={{ background: "#09090c" }}
        onClick={(event) => event.stopPropagation()}
      >
        {/* Figma 279:965 / 279:973 / 279:981 confirm dialogs. */}
        <h2 id={titleId} className="text-center text-[20px] leading-[23px] font-bold text-white">
          {title}
        </h2>
        <div className="mx-auto mt-[15px] max-w-[303px] text-center text-[14px] leading-[16px] text-[#a6a0a3] [&_b]:font-bold [&_strong]:font-bold">
          {children}
        </div>
        <div className="mt-[20px]">{footer}</div>
      </div>
    </div>
  );
}

export function GiftDialogButtons({
  cancelLabel,
  confirmLabel,
  onCancel,
  onConfirm,
  busy = false,
  confirmDisabled = false,
}: {
  cancelLabel: string;
  confirmLabel: string;
  onCancel: () => void;
  onConfirm: () => void;
  busy?: boolean;
  confirmDisabled?: boolean;
}) {
  return (
    <div className="flex gap-[6px]">
      <button
        type="button"
        disabled={busy}
        className="anim-press flex h-[45px] flex-1 items-center justify-center rounded-[5px] bg-[#292529] text-[16px] font-bold text-white disabled:opacity-50"
        onClick={onCancel}
      >
        {cancelLabel}
      </button>
      <button
        type="button"
        disabled={busy || confirmDisabled}
        className="anim-press anim-btn-shimmer flex h-[45px] flex-1 items-center justify-center rounded-[5px] text-[16px] font-bold text-white disabled:opacity-50"
        style={{ backgroundImage: "linear-gradient(90deg, #da2220 0%, #ff263d 49.5%, #da2220 100%)" }}
        onClick={onConfirm}
      >
        {confirmLabel}
      </button>
    </div>
  );
}
