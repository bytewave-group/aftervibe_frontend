"use client";

import { GuardedLink } from "@/components/auth/GuardedLink";
import { useAuth } from "@/components/auth/AuthProvider";
import { useHomeTab, type HomeTab } from "@/components/layout/HomeTabProvider";
import { isModifiedClick } from "@/components/navigation/instant-nav";
import { useTranslations } from "@/i18n/locale-provider";
import Image from "next/image";
import { canonicalPath } from "@/components/navigation/nav-direction";
import { usePathname } from "next/navigation";

interface NavItem {
  href: string;
  tab?: HomeTab;
  labelKey: "nav.home" | "nav.gifts" | "nav.profile";
  icon?: { src: string; width: number; height: number };
}

/** Figma 279:127: 首页 / 礼物 / 我的, three equal columns. */
const items: NavItem[] = [
  {
    href: "/",
    tab: "home",
    labelKey: "nav.home",
    icon: { src: "/images/voxx/nav-home.svg", width: 20, height: 21 },
  },
  {
    href: "/gifts",
    labelKey: "nav.gifts",
  },
  {
    href: "/?tab=me",
    tab: "me",
    labelKey: "nav.profile",
    icon: { src: "/images/voxx/nav-profile.svg", width: 22, height: 22 },
  },
];

const ACTIVE = "#da2220";
/** Figma bar is 440×102 with the centre dip. */
const BAR_HEIGHT = 102;
/** The 67px gift circle starts 35px above the bar top. */
const GIFT_RAISE = 35;
const GIFT_SIZE = 67;
const NAV_HEIGHT = BAR_HEIGHT + GIFT_RAISE;

/**
 * Full-width Figma bar (nav-bar.svg: black, flat top with the curved centre dip), docked to the bottom
 * edge; the fill continues down through env(safe-area-inset-bottom).
 */
export function BottomNavBarShape() {
  return (
    <div className="pointer-events-auto absolute inset-x-0 bottom-0" aria-hidden="true">
      <div
        className="w-full bg-[length:100%_100%] bg-no-repeat"
        style={{ height: BAR_HEIGHT, backgroundImage: "url(/images/voxx/nav-bar.svg)" }}
      />
      <div style={{ height: "env(safe-area-inset-bottom)", background: "#000" }} />
    </div>
  );
}

function NavIcon({ src, width, height, color }: { src: string; width: number; height: number; color: string }) {
  const mask = `url(${src}) center / contain no-repeat`;
  return (
    <span
      className="block"
      style={{ width, height, backgroundColor: color, WebkitMask: mask, mask }}
    />
  );
}

export function BottomNav() {
  const pathname = canonicalPath(usePathname() ?? "/");
  const t = useTranslations();
  const { isAuthed } = useAuth();
  const { tab, setTab } = useHomeTab();
  const onHome = pathname === "/";

  return (
    <nav
      className="pointer-events-none absolute inset-x-0 bottom-0 z-30 pb-[env(safe-area-inset-bottom)]"
      aria-label={t("nav.aria")}
    >
      <BottomNavBarShape />
      <div className="relative" style={{ height: NAV_HEIGHT }}>
        <ul className="pointer-events-auto absolute inset-0 grid grid-cols-3">
          {items.map((item) => {
            const active =
              item.tab === "home"
                ? onHome && tab !== "me"
                : item.tab === "me"
                  ? onHome && tab === "me"
                  : pathname === item.href;

            const switchInPlace =
              onHome && item.tab && (item.tab === "home" || isAuthed);

            const isGift = !item.icon;
            const color = active ? ACTIVE : "#ffffff";

            return (
              <li key={item.href} className="relative flex justify-center">
                <GuardedLink
                  href={item.href}
                  className="anim-press flex h-full w-full flex-col items-center no-underline"
                  aria-current={active ? "page" : undefined}
                  onClick={(event) => {
                    if (!switchInPlace || !item.tab || isModifiedClick(event)) {
                      return;
                    }
                    event.preventDefault();
                    setTab(item.tab);
                  }}
                >
                  {/* Active indicator: 30×5 red, bottom-rounded, on the top edge of the bar */}
                  {active ? (
                    <span
                      className="absolute left-1/2 h-[5px] w-[30px] -translate-x-1/2 rounded-b-full"
                      style={{ top: GIFT_RAISE, background: ACTIVE }}
                      aria-hidden="true"
                    />
                  ) : null}

                  {isGift ? (
                    // Figma 279:169 (Group 152): 67×67 export of the circle (1px #da2220 ring + centred red
                    // radial glow) with the 47×47 butterfly 10px inset, rendered at its exact size.
                    <Image
                      src="/images/voxx/nav-gift-button.png"
                      alt=""
                      width={GIFT_SIZE * 3}
                      height={GIFT_SIZE * 3}
                      className="anim-heart-pulse absolute top-0 left-1/2 size-[67px] -translate-x-1/2"
                      priority
                    />
                  ) : (
                    <span
                      className="absolute left-1/2 flex h-[21px] -translate-x-1/2 items-center justify-center"
                      style={{ top: GIFT_RAISE + 15 }}
                    >
                      <NavIcon
                        src={item.icon!.src}
                        width={item.icon!.width}
                        height={item.icon!.height}
                        color={color}
                      />
                    </span>
                  )}

                  <span
                    className="absolute left-1/2 -translate-x-1/2 text-[9px] leading-none font-normal whitespace-nowrap"
                    style={{ top: GIFT_RAISE + 45, color }}
                  >
                    {t(item.labelKey)}
                  </span>
                </GuardedLink>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}
