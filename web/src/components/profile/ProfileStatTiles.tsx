"use client";

import { ForwardLink } from "@/components/navigation/ForwardLink";
import { Bone } from "@/components/navigation/PageSkeletons";
import { useTranslations } from "@/i18n/locale-provider";
import { loadInventory } from "@/lib/api/inventory";
import { useEffect, useState, type ReactNode } from "react";

/**
 * Figma 279:506 / 279:507: two 77px #181316 tiles (196 + 15 gap + 197) under the 钱包 card.
 * 15px icon + 10px gap + 10px grey label on the first line (22px from the top), 15px bold white value
 * on the second (40px from the top), content 25px from the tile's left edge.
 */
function StatTile({
  href,
  icon,
  label,
  children,
}: {
  href: string;
  icon: string;
  label: string;
  children: ReactNode;
}) {
  return (
    <ForwardLink
      href={href}
      className="anim-press flex h-[77px] min-w-0 flex-col rounded-[10px] pt-[22px] pl-[25px] no-underline"
      style={{ background: "#181316" }}
    >
      <span className="flex h-[15px] items-center gap-[10px]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={icon} alt="" width={15} height={15} className="size-[15px] shrink-0 object-contain" />
        <span className="truncate text-[10px] leading-none font-normal text-[#a6a0a3]">{label}</span>
      </span>
      <span className="mt-[7px] text-[15px] leading-[17px] font-bold text-white tabular-nums">{children}</span>
    </ForwardLink>
  );
}

function formatPoints(value: number): string {
  return value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function ProfileStatTiles({ points }: { points: number }) {
  const t = useTranslations();
  const [inventoryCount, setInventoryCount] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    void loadInventory()
      .then((data) => {
        if (cancelled) return;
        const total = data.items
          .filter((item) => item.status === "active")
          .reduce((sum, item) => sum + item.remainingQty, 0);
        setInventoryCount(total);
      })
      .catch(() => {
        if (!cancelled) setInventoryCount(0);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="anim-fade-up mx-[16px] mt-[15px] grid grid-cols-2 gap-[15px] [--stagger:2]">
      <StatTile href="/mall" icon="/images/voxx/profile-points-icon.png" label={t("profile.points")}>
        {formatPoints(points)}
      </StatTile>
      <StatTile href="/inventory" icon="/images/voxx/profile-inventory-icon.png" label={t("profile.inventory")}>
        {inventoryCount === null ? (
          <Bone className="block h-[15px] w-[40px] rounded-full" />
        ) : (
          inventoryCount.toLocaleString("en-US")
        )}
      </StatTile>
    </div>
  );
}
