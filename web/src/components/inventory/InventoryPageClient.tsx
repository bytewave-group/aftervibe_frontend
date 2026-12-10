"use client";

import { SafeImage } from "@/components/media/SafeImage";
import { useLocale } from "@/i18n/locale-provider";
import { formatSlashDateRange } from "@/lib/format/datetime";
import type { InventoryData, InventoryItem } from "@/lib/mock/inventory";
import { useMemo, type ReactNode } from "react";

export function InventoryPageClient({ initialData }: { initialData: InventoryData }) {
  const { t } = useLocale();

  const itemName = (item: InventoryItem) =>
    item.nameKey ? t(`inventory.items.${item.nameKey}`) : (item.name || "");

  const inStock = useMemo(
    () => initialData.items.filter((item) => item.status === "active"),
    [initialData.items],
  );
  const usedUp = useMemo(
    () => initialData.items.filter((item) => item.status === "finished"),
    [initialData.items],
  );
  const expired = useMemo(
    () => initialData.items.filter((item) => item.status === "expired"),
    [initialData.items],
  );

  const sections = [
    { key: "inStock", title: t("inventory.inStock"), items: inStock, muted: false },
    { key: "usedUp", title: t("inventory.usedUp"), items: usedUp, muted: false },
    { key: "expired", title: t("inventory.expiredSection"), items: expired, muted: true },
  ];

  return (
    <div className="px-6 pb-8">
      {sections.map((section, index) => (
        <InventorySection
          key={section.key}
          title={section.title}
          muted={section.muted}
          className={index === 0 ? "mt-[36px]" : "mt-[25px]"}
        >
          {section.items.length === 0 ? (
            <p className="py-8 text-center text-[13px] text-white/50">
              {t("inventory.emptySection")}
            </p>
          ) : (
            <ul className="anim-stagger flex flex-col gap-2.5">
              {section.items.map((item) => (
                <InventoryCard
                  key={item.id}
                  item={item}
                  name={itemName(item)}
                  muted={section.muted}
                />
              ))}
            </ul>
          )}
        </InventorySection>
      ))}
    </div>
  );
}

function InventorySection({
  title,
  muted = false,
  className = "mt-[36px]",
  children,
}: {
  title: string;
  muted?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={className}>
      <h2 className="pl-[11px] text-[20px] leading-[23px] font-bold text-white">{title}</h2>
      {/* Figma 279:620: red rule under live sections, grey 3px rule under 已过期. */}
      <div className="mt-[15px] h-[3px] w-full" style={{ background: muted ? "#555555" : "#da2220" }} />
      <div className="mt-[15px]">{children}</div>
    </section>
  );
}

function InventoryCard({
  item,
  name,
  muted,
}: {
  item: InventoryItem;
  name: string;
  muted: boolean;
}) {
  const { t } = useLocale();
  const range = formatSlashDateRange(item.storedAt, item.expiresAt);
  const nameColor = muted ? "text-[#555555]" : "text-white";
  const dateColor = muted ? "text-[#555555]" : "text-[#a6a0a3]";
  const qtyColor = muted ? "text-[#555555]" : "text-white";
  const codeText = muted ? "text-[#1e1e1e]" : "text-white";

  return (
    <li className="relative flex h-[93px] items-center rounded-[10px] pr-[25px] pl-[6px]"
      style={{ background: "#181316" }}>
      <div className="relative size-20 shrink-0 overflow-hidden rounded-[5px] bg-[#2a2a2a]">
        <SafeImage
          src={item.image}
          alt=""
          fill
          sizes="80px"
          className={`object-cover ${muted ? "grayscale brightness-[0.73]" : ""}`}
        />
      </div>
      <div className="ml-5 min-w-0 flex-1">
        <div className="flex items-center gap-[13px]">
          <p className={`truncate text-[14px] leading-4 font-bold ${nameColor}`}>{name}</p>
          {item.code ? (
            <span className="flex h-4 shrink-0 items-center rounded-full px-2 text-[10px] leading-[11px]"
              style={{ background: muted ? "#555555" : "#da2220" }}>
              <span className={codeText}>{t("inventory.code", { code: item.code })}</span>
            </span>
          ) : null}
        </div>
        {range ? (
          <p className={`mt-2.5 truncate text-[10px] leading-[11px] ${dateColor}`}>{range}</p>
        ) : null}
      </div>
      <p className={`ml-3 shrink-0 text-[20px] leading-[23px] font-bold tabular-nums ${qtyColor}`}>
        {t("inventory.qtyShort", { n: item.remainingQty })}
      </p>
    </li>
  );
}
