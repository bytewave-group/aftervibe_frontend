"use client";

import { useAuth } from "@/components/auth/AuthProvider";
import { useRequireAuth } from "@/components/auth/useRequireAuth";
import { useNavTrigger, usePrefetch } from "@/components/navigation/instant-nav";
import { NAV_FORWARD } from "@/components/navigation/nav-direction";
import { useNavDirection } from "@/components/navigation/NavDirectionProvider";
import { useTranslations } from "@/i18n/locale-provider";
import type { CSSProperties, ReactNode } from "react";

/** Figma 279:127 header: logo (70×38), rankings pill (227×38) and bell button (38×38), all #181316. */
export const TOPBAR_SURFACE = "#181316";

function NavIconButton({
  href,
  className,
  style,
  ariaLabel,
  children,
}: {
  href: string;
  className: string;
  style?: CSSProperties;
  ariaLabel: string;
  children: ReactNode;
}) {
  const { isAuthed } = useAuth();
  const requireAuth = useRequireAuth();
  const { setNavDirection } = useNavDirection();
  const trigger = useNavTrigger(href, NAV_FORWARD, isAuthed);
  usePrefetch(href, isAuthed);

  return (
    <button
      type="button"
      aria-label={ariaLabel}
      className={className}
      style={style}
      onPointerDown={trigger.onPointerDown}
      onClick={() => {
        if (!requireAuth(href)) return;
        setNavDirection(NAV_FORWARD);
        trigger.commit();
      }}
    >
      {children}
    </button>
  );
}

/** Home header: the tonight-rankings marquee pill (passed in) and the notifications bell. */
export function TopBar({ marquee }: { marquee: ReactNode }) {
  const t = useTranslations();

  return (
    <header className="relative z-20 px-[16px] pt-[15px] pb-[15px] [padding-top:max(15px,env(safe-area-inset-top))]">
      <div className="flex h-[38px] items-center">
        <div className="h-[38px] min-w-0 flex-1">
          {marquee}
        </div>
        <NavIconButton
          href="/notifications"
          ariaLabel={t("common.notifications")}
          className="anim-press mr-[8px] ml-[15px] flex size-[38px] shrink-0 items-center justify-center rounded-full"
          style={{ background: TOPBAR_SURFACE }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/voxx/icon-bell.svg" alt="" width={18} height={21} />
        </NavIconButton>
      </div>
    </header>
  );
}
