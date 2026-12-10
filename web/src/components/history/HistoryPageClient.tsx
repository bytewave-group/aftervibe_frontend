"use client";

import { SafeImage } from "@/components/media/SafeImage";
import { useLocale } from "@/i18n/locale-provider";
import { formatInteger } from "@/lib/format/datetime";
import type { GiftRecord, HistoryTab, RechargeRecord } from "@/lib/mock/history";
import { GIFT_PLACEHOLDER_IMAGE } from "@/lib/mock/history";
import { formatZonedDate, parseDateTime, zonedParts } from "@/lib/format/datetime";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

function tabFromSearch(search: URLSearchParams): HistoryTab {
  return search.get("tab") === "recharge" ? "recharge" : "gift";
}

function giftDateLabel(value: string, locale: "zh" | "en"): string {
  const date = parseDateTime(value);
  if (!date) {
    return "";
  }
  const parts = zonedParts(date);
  return parts ? formatZonedDate(parts, locale) : "";
}

/** Design format: "Sep 20 ,2026" (space before the comma). */
function rechargeDateLabel(value: string): string {
  const date = parseDateTime(value);
  if (!date) {
    return "";
  }
  const parts = zonedParts(date);
  return parts ? `${formatZonedDate(parts, "en")} ,${parts.year}` : "";
}

function formatAmount(currency: string, amount: number): string {
  return `${currency} ${amount.toFixed(2)}`;
}

export function HistoryPageClient({
  gifts,
  recharges,
}: {
  gifts: GiftRecord[];
  recharges: RechargeRecord[];
}) {
  const { locale, t } = useLocale();
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const tab = tabFromSearch(searchParams);

  const setTab = (next: HistoryTab) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", next);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  };

  return (
    <div className="px-[24px] pb-8">
      <div className="mt-[20px] flex gap-[10px]">
        {(["gift", "recharge"] as const).map((value) => {
          const active = tab === value;
          return (
            <button
              key={value}
              type="button"
              onClick={() => setTab(value)}
              className={`anim-press h-[50px] flex-1 rounded-[5px] text-[15px] leading-none font-bold transition-colors duration-[var(--motion-base)] ease-[var(--ease-motion)] motion-reduce:transition-none ${
                active
                  ? "bg-[#da2220] text-white"
                  : "bg-[#292529] text-white"
              }`}
            >
              {value === "gift" ? t("history.tabGift") : t("history.tabRecharge")}
            </button>
          );
        })}
      </div>

      {tab === "gift" ? (
        gifts.length === 0 ? (
          <p className="py-10 text-center text-[13px] text-white/50">{t("history.emptyGift")}</p>
        ) : (
          <>
            <ul className="anim-stagger mt-[20px] flex flex-col gap-[10px]">
              {gifts.map((item) => (
                <li
                  key={item.id}
                  className="flex min-h-[75px] items-center rounded-[10px] py-[10px] pr-[37px] pl-[16px]"
                  style={{ background: "#181316" }}
                >
                  {/* Figma 279:662: recipient, gift art + name/date, quantity. */}
                  <p className="w-[146px] min-w-0 shrink-0 truncate text-[15px] leading-[17px] font-bold text-white">
                    {item.recipientName}
                  </p>
                  <div className="relative size-[51px] shrink-0 overflow-hidden">
                    <SafeImage
                      src={item.image}
                      alt=""
                      fill
                      sizes="51px"
                      className="object-contain"
                      fallback={GIFT_PLACEHOLDER_IMAGE}
                    />
                  </div>
                  <div className="ml-[14px] min-w-0 flex-1">
                    <p className="truncate text-[12px] leading-[14px] font-bold text-white">{item.giftName}</p>
                    <p className="mt-[5px] truncate text-[12px] leading-[14px] text-[#a6a0a3]">
                      {giftDateLabel(item.sentAt, locale)}
                    </p>
                    {item.totalAmount != null && item.totalAmount > 0 ? (
                      <p className="mt-[3px] flex items-center gap-1 text-[11px] leading-none text-[#a6a0a3]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src="/images/diamond.png" alt="" width={11} height={11} className="size-[11px] object-contain" />
                        <span className="tabular-nums">{formatInteger(item.totalAmount)}</span>
                      </p>
                    ) : null}
                  </div>
                  <p className="ml-2 shrink-0 text-[15px] leading-[17px] font-bold text-white tabular-nums">
                    {t("history.giftQty", { n: item.quantity })}
                  </p>
                </li>
              ))}
            </ul>
            <p className="mt-[30px] text-center text-[12px] leading-none text-white">
              {t("history.retention")}
            </p>
          </>
        )
      ) : recharges.length === 0 ? (
        <p className="py-10 text-center text-[13px] text-white/50">{t("history.emptyRecharge")}</p>
      ) : (
        <ul className="anim-stagger mt-[20px] flex flex-col gap-[10px]">
          {recharges.map((item) => (
            <li key={item.orderNo}>
              <Link
                href={`/profile/history/recharge?id=${encodeURIComponent(item.orderNo)}`}
                prefetch={false}
                className="flex min-h-[77px] items-center rounded-[10px] py-[12px] pr-[12px] pl-[20px]"
                style={{ background: "#181316" }}
              >
                {item.method ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={item.method === "bank" ? "/images/icon-bank.svg" : "/images/icon-ewallet.svg"}
                    alt=""
                    width={24}
                    height={24}
                    className="w-[24px] shrink-0"
                  />
                ) : null}
                <div className={item.method ? "ml-[20px] min-w-0 flex-1" : "min-w-0 flex-1"}>
                  {/* Figma 279:691: method on top, provider below in grey. */}
                  <p className="truncate text-[15px] leading-[17px] font-bold text-white">
                    {item.method === "bank"
                      ? t("history.categoryBank")
                      : item.method === "ewallet"
                        ? t("history.categoryEwallet")
                        : item.provider || t("history.dash")}
                  </p>
                  {item.method ? (
                    <p className="mt-[5px] truncate text-[15px] leading-[17px] text-[#a6a0a3]">
                      {item.provider || t("history.dash")}
                    </p>
                  ) : null}
                </div>
                <div className="ml-3 shrink-0 text-right">
                  <p className="text-[15px] leading-[17px] font-bold text-white tabular-nums">
                    {formatAmount(item.currency, item.amount)}
                  </p>
                  <p className="mt-[5px] text-[15px] leading-[17px] text-[#a6a0a3]">
                    {rechargeDateLabel(item.createdAt)}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
