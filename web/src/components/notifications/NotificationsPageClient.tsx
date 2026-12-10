"use client";

import { useLocale } from "@/i18n/locale-provider";
import {
  markAllNotificationsRead,
  markNotificationRead,
} from "@/lib/api/notifications";
import { formatRelativeTime } from "@/lib/format/datetime";
import type { NotificationItem, NotificationsData } from "@/lib/mock/notifications";
import { useRouter } from "next/navigation";
import { useState } from "react";

const TITLE_KEYS: Record<NonNullable<NotificationItem["titleKey"]>, string> = {
  welcome: "notificationsPage.items.welcomeTitle",
  gift: "notificationsPage.items.giftTitle",
  coins: "notificationsPage.items.coinsTitle",
  reward: "notificationsPage.items.rewardTitle",
  ladies: "notificationsPage.items.ladiesTitle",
};

const BODY_KEYS: Record<NonNullable<NotificationItem["bodyKey"]>, string> = {
  welcome: "notificationsPage.items.welcomeBody",
  gift: "notificationsPage.items.giftBody",
  coins: "notificationsPage.items.coinsBody",
  reward: "notificationsPage.items.rewardBody",
  ladies: "notificationsPage.items.ladiesBody",
};

/** Gift notifications with backend params render in the UI language; older rows keep the stored text. */
function itemTitle(item: NotificationItem, t: (key: string, values?: Record<string, string | number>) => string): string {
  const gift = item.type === "gift_received" ? item.giftParams : null;
  if (gift) {
    return gift.quantity > 1
      ? t("notificationsPage.items.giftReceivedTitleQty", { sender: gift.sender, gift: gift.gift, n: gift.quantity })
      : t("notificationsPage.items.giftReceivedTitle", { sender: gift.sender, gift: gift.gift });
  }
  return item.titleKey ? t(TITLE_KEYS[item.titleKey]) : item.title;
}

function itemBody(item: NotificationItem, t: (key: string, values?: Record<string, string | number>) => string): string {
  const gift = item.type === "gift_received" ? item.giftParams : null;
  if (gift) {
    return gift.points > 0 ? t("notificationsPage.items.giftReceivedBody", { n: gift.points }) : "";
  }
  return item.bodyKey ? t(BODY_KEYS[item.bodyKey]) : item.body;
}


export function NotificationsPageClient({
  initialData,
}: {
  initialData: NotificationsData;
}) {
  const { locale, t } = useLocale();
  const router = useRouter();
  const [data, setData] = useState(initialData);

  const openItem = async (item: NotificationItem) => {
    if (!item.readAt) {
      try {
        setData(await markNotificationRead(data.items, item.id));
      } catch (error) {
        console.warn("[notifications] mark read failed", error);
      }
    }
    // A received gift opens the received-gifts page.
    if (item.type === "gift_received") {
      router.push("/profile/received-gifts");
    }
  };

  const markAll = async () => {
    if (data.unreadCount === 0) {
      return;
    }
    try {
      setData(await markAllNotificationsRead(data.items));
    } catch (error) {
      console.warn("[notifications] mark all read failed", error);
    }
  };

  return (
    <div className="px-[13px] pb-8">
      {/* Figma 279:290: summary line with red dot, then 100px #181316 cards with the calendar glyph. */}
      <div className="mt-[15px] flex items-center justify-between pr-[11px] pl-[24px]">
        <p className="flex items-center gap-[9px] text-[15px] leading-[17px] text-white">
          {data.unreadCount > 0
            ? t("notificationsPage.unread", { n: data.unreadCount })
            : t("notificationsPage.allRead")}
          {data.unreadCount > 0 ? <span className="size-[7px] rounded-full bg-[#ff0000]" /> : null}
        </p>
        {data.unreadCount > 0 ? (
          <button
            type="button"
            className="anim-press text-[13px] leading-none font-bold text-[#da2220]"
            onClick={() => void markAll()}
          >
            {t("notificationsPage.markAll")}
          </button>
        ) : null}
      </div>

      {data.items.length === 0 ? (
        <p className="py-10 text-center text-[13px] text-[#a6a0a3]">
          {t("notificationsPage.empty")}
        </p>
      ) : (
        <ul className="anim-stagger mt-[15px] flex flex-col gap-[7px]">
          {data.items.map((item) => {
            const unread = !item.readAt;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => void openItem(item)}
                  className={`anim-press flex min-h-[100px] w-full items-center rounded-[10px] py-[20px] pr-[36px] pl-[44px] text-left transition-opacity duration-[var(--motion-base)] ease-[var(--ease-motion)] ${
                    unread ? "" : "opacity-60"
                  }`}
                  style={{ background: "#181316" }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/images/voxx/icon-notice.svg" alt="" width={32} height={36} className="shrink-0" />
                  <span className="ml-[32px] min-w-0 flex-1">
                    <span className="flex items-start justify-between gap-3">
                      <span className="flex min-w-0 items-center gap-[6px] text-[14px] leading-[16px] font-bold text-white">
                        <span className="truncate">{itemTitle(item, t)}</span>
                        {unread ? <span className="size-[6px] shrink-0 rounded-full bg-[#ff0000]" /> : null}
                      </span>
                      <span className="shrink-0 text-[12px] leading-[14px] text-white">
                        {formatRelativeTime(item.createdAt, locale, t)}
                      </span>
                    </span>
                    <span className="mt-[7px] line-clamp-2 block text-[12px] leading-[14px] text-[#a6a0a3]">
                      {itemBody(item, t)}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
