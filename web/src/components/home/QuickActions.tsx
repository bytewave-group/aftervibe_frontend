"use client";

import { GuardedLink } from "@/components/auth/GuardedLink";
import { useCheckin } from "@/components/checkin/CheckinHost";
import { useRequireAuth } from "@/components/auth/useRequireAuth";
import { ForwardLink } from "@/components/navigation/ForwardLink";
import Image from "next/image";
import type { CSSProperties, ReactNode } from "react";
import type { QuickAction } from "@/lib/mock/home";

interface QuickActionsProps {
  actions: (QuickAction & { label: string })[];
  ariaLabel: string;
}

/**
 * Figma 279:127 quick-action cards (343:15 / 343:18 / 343:20 / 343:22): 90×93 black cards with a red-tinted
 * bottom wash, a 30px red-bordered title strip and the artwork placed in the lower part of the card.
 */
const ART: Record<
  QuickAction["id"],
  { src: string; left: string; top: string; width: string; height: string; wash: string }
> = {
  checkin: {
    src: "/images/voxx/action-checkin.png",
    left: "27.93%",
    top: "30.84%",
    width: "44.14%",
    height: "64.49%",
    wash: "#da222059",
  },
  spin: {
    src: "/images/voxx/action-spin.png",
    left: "30.55%",
    top: "30.84%",
    width: "38.90%",
    height: "64.49%",
    wash: "#da22204d",
  },
  mall: {
    src: "/images/voxx/action-mall.png",
    left: "27.93%",
    top: "30.84%",
    width: "44.14%",
    height: "64.49%",
    wash: "#da222059",
  },
  inventory: {
    src: "/images/voxx/action-inventory.png",
    left: "27.93%",
    top: "30.84%",
    width: "44.14%",
    height: "64.49%",
    wash: "#da222059",
  },
};

const CARD_CLASS =
  "anim-press relative flex min-w-0 flex-1 flex-col overflow-hidden rounded-[10px] no-underline";

const CARD_STYLE: CSSProperties = {
  aspectRatio: "16 / 10",
  border: "1px solid #2c0706",
  boxShadow: "0px 4px 4px 0px #65000f80",
  background: "#000",
};

function ActionCard({ action, index }: { action: QuickAction & { label: string }; index: number }) {
  const art = ART[action.id];
  return (
    <>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{ backgroundImage: `linear-gradient(180deg, #00000000 0%, ${art.wash} 100%)` }}
      />
      <span
        aria-hidden="true"
        className="anim-bounce-in absolute"
        style={{
          left: art.left,
          top: art.top,
          width: art.width,
          height: art.height,
          animationDelay: `${index * 65}ms`,
        }}
      >
        <Image src={art.src} alt="" fill sizes="(max-width: 440px) 30vw, 120px" className="object-contain" />
      </span>
      <span
        className="relative flex h-[30px] w-full shrink-0 items-center justify-center rounded-t-[10px]"
        style={{
          border: "1px solid #da2220",
          backgroundImage:
            "linear-gradient(117.4deg, rgba(218, 34, 32, 0.35) 11.2%, rgba(0, 0, 0, 0) 50%, rgba(218, 34, 32, 0.35) 88.8%), linear-gradient(#000, #000)",
        }}
      >
        <span
          className="text-[12px] leading-none font-bold whitespace-nowrap"
          style={{
            backgroundImage: "linear-gradient(180deg, #fff 40%, rgba(218, 34, 32, 0.4) 100%)",
            WebkitBackgroundClip: "text",
            backgroundClip: "text",
            color: "transparent",
          }}
        >
          {action.label}
        </span>
      </span>
    </>
  );
}

export function QuickActions({ actions, ariaLabel }: QuickActionsProps) {
  const { openCheckin } = useCheckin();
  const requireAuth = useRequireAuth();

  const card = (action: QuickAction & { label: string }, index: number): ReactNode =>
    action.id === "checkin" ? (
      <button
        key={action.id}
        type="button"
        className={CARD_CLASS}
        style={CARD_STYLE}
        aria-label={action.label}
        onClick={() => {
          if (requireAuth("/?checkin=1")) {
            openCheckin();
          }
        }}
      >
        <ActionCard action={action} index={index} />
      </button>
    ) : action.id === "mall" ? (
      <ForwardLink
        key={action.id}
        href={action.href}
        className={CARD_CLASS}
        style={CARD_STYLE}
        aria-label={action.label}
      >
        <ActionCard action={action} index={index} />
      </ForwardLink>
    ) : (
      <GuardedLink
        key={action.id}
        href={action.href}
        className={CARD_CLASS}
        style={CARD_STYLE}
        aria-label={action.label}
      >
        <ActionCard action={action} index={index} />
      </GuardedLink>
    );

  return (
    <nav className="mt-[15px] grid grid-cols-2 items-start gap-[16px] px-[16px]" aria-label={ariaLabel}>
      {actions.map(card)}
    </nav>
  );
}
