"use client";

import { EventSocialBar } from "@/components/events/EventSocialBar";
import { SafeImage } from "@/components/media/SafeImage";
import { useLocale } from "@/i18n/locale-provider";
import { formatEventSchedule } from "@/lib/events/schedule";
import type { EventDetail } from "@/lib/mock/event-detail";
import { EVENT_PLACEHOLDER_IMAGE } from "@/lib/mock/events";

export function EventDetailView({ event }: { event: EventDetail }) {
  const { locale, t } = useLocale();
  const schedule = formatEventSchedule(event, locale);
  const description = event.descriptionKey
    ? t(`eventDetail.descriptions.${event.descriptionKey}`)
    : event.description;

  return (
    <article className="anim-fade-up px-[24px] pb-8">
      {/* Figma 279:810 活动 block: 392-wide poster, 12px copy, grey date. */}
      <div className="relative mt-[15px] aspect-[392/210] overflow-hidden rounded-[10px] bg-[#181316]">
        <SafeImage
          src={event.image}
          alt=""
          fill
          sizes="(max-width: 440px) 100vw, 440px"
          className="object-cover"
          fallback={EVENT_PLACEHOLDER_IMAGE}
          priority
        />
        {event.isHot ? (
          <span className="anim-scale-in anim-glow absolute top-3 right-3 rounded-[4px] bg-[#da2220] px-[8px] py-[4px] text-[11px] leading-none font-bold text-white">
            {t("home.events.hot")}
          </span>
        ) : null}
      </div>

      <h2 className="mt-[15px] text-[16px] leading-tight font-bold text-white">{event.title}</h2>

      {schedule ? (
        <p className="mt-[8px] text-[12px] leading-none text-[#a6a0a3]">
          <span className="font-bold text-white">{t("eventDetail.time")} · </span>
          {schedule}
        </p>
      ) : null}

      {event.location ? (
        <p className="mt-[6px] text-[12px] leading-none text-[#a6a0a3]">
          <span className="font-bold text-white">{t("eventDetail.location")} · </span>
          {event.location}
        </p>
      ) : null}

      {description ? (
        <p className="mt-[12px] text-[12px] leading-[15px] whitespace-pre-line text-white">
          {description}
        </p>
      ) : null}

      <EventSocialBar event={event} />
    </article>
  );
}
