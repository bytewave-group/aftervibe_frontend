"use client";

import { BackLink } from "@/components/navigation/BackLink";
import { useTranslations } from "@/i18n/locale-provider";
import type { ReactNode } from "react";

export function GiftFlowHeader({
  titleKey,
  backHref,
  right,
  children,
}: {
  titleKey: string;
  backHref: string;
  right?: ReactNode;
  children?: ReactNode;
}) {
  const t = useTranslations();

  return (
    <header
      className="relative z-20 px-6 pt-[16px] pb-[12px] [padding-top:max(16px,env(safe-area-inset-top))]"
      style={{ background: "#00000033" }}
    >
      <div className="relative flex h-[32px] items-center">
        <BackLink href={backHref} ariaLabel={t("common.back")}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/icon-back.svg" alt="" width={13.9167} height={23.8333} />
        </BackLink>
        <h1 className={`pointer-events-none absolute inset-x-8 text-center text-[20px] leading-none font-bold text-white ${right ? "px-10" : ""}`}>
          {t(titleKey)}
        </h1>
        {right ? (
          <div className="relative z-10 ml-auto flex items-center">{right}</div>
        ) : null}
      </div>
      {children}
    </header>
  );
}
