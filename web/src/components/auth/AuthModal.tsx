"use client";

import { AuthLoginForm } from "@/components/auth/AuthLoginForm";
import { AuthRegisterForm } from "@/components/auth/AuthRegisterForm";
import { PoweredByAfterVibe } from "@/components/common/PoweredByAfterVibe";
import { useTranslations } from "@/i18n/locale-provider";
import { useEffect, useId, useRef } from "react";

export type AuthMode = "login" | "register";

interface AuthModalProps {
  mode: AuthMode;
  redirectTo: string;
  onClose: () => void;
  onSwitch: (mode: AuthMode) => void;
  exiting?: boolean;
}

export function AuthModal({ mode, redirectTo, onClose, onSwitch, exiting = false }: AuthModalProps) {
  const t = useTranslations();
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [onClose, mode]);

  const isLogin = mode === "login";

  return (
    <div
      className={`anim-backdrop fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/75 px-[12px] py-6 ${exiting ? "is-exit" : ""}`}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`anim-sheet relative my-auto w-full max-w-[416px] max-h-[calc(100dvh-3rem)] overflow-x-hidden overflow-y-auto rounded-[20px] border border-solid border-[#65000f] px-[16px] pb-[22px] ${exiting ? "is-exit" : ""}`}
        style={{ background: "#09090c" }}
        onClick={(event) => event.stopPropagation()}
      >
        {/* Figma 279:44 header: club photo under a fading mask, VOXX CLUB wordmark and logo. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[300px]"
          style={{
            backgroundImage: "url(/images/voxx/auth-bg.webp)",
            backgroundSize: "cover",
            backgroundPosition: "center top",
            maskImage: "linear-gradient(to bottom, rgba(0,0,0,0.63) 0%, rgba(0,0,0,0.63) 45%, transparent 100%)",
            WebkitMaskImage:
              "linear-gradient(to bottom, rgba(0,0,0,0.63) 0%, rgba(0,0,0,0.63) 45%, transparent 100%)",
          }}
        />
        <button
          ref={closeRef}
          type="button"
          className="anim-press absolute top-[12px] right-[12px] z-10 flex size-8 items-center justify-center text-white"
          aria-label={t("login.closeAria")}
          onClick={onClose}
        >
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
            <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>

        <div className="relative flex flex-col items-center pt-[30px]">
          <p className="text-[16px] leading-none tracking-[6.72px] text-white uppercase">VOXX CLUB</p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/voxx/auth-logo.png" alt="VOXX" width={200} height={110} className="mt-[14px] h-[110px] w-[200px] object-contain" />
        </div>

        <div className="relative">
          <h2 id={titleId} className="mt-[28px] pl-[2px] text-[16px] leading-none tracking-[0.8px] text-white uppercase">
            {isLogin ? t("login.title") : t("register.title")}
          </h2>

          {isLogin ? (
            <AuthLoginForm redirectTo={redirectTo} />
          ) : (
            <AuthRegisterForm redirectTo={redirectTo} />
          )}

          <p className="mt-[22px] text-center text-[12px] leading-none text-white">
            {isLogin ? t("login.switchHint") : t("register.switchHint")}
            <button
              type="button"
              className="anim-press ml-1 text-[12px] leading-none font-bold text-[#da2220]"
              onClick={() => onSwitch(isLogin ? "register" : "login")}
            >
              {isLogin ? t("login.switchAction") : t("register.switchAction")}
            </button>
          </p>
          <PoweredByAfterVibe className="mt-5" />
        </div>
      </div>
    </div>
  );
}
