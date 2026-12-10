"use client";

import { ForwardLink } from "@/components/navigation/ForwardLink";
import { SafeImage } from "@/components/media/SafeImage";
import { EVENT_PLACEHOLDER_IMAGE, type EventItem } from "@/lib/mock/events";

interface EventCardProps {
  event: EventItem;
  hotLabel: string;
  ariaLabel: string;
}

/** Figma 279:182: 200×125 #181316 card, 190×80 cover inset 5px, title 13px. */
export function EventCard({ event, hotLabel, ariaLabel }: EventCardProps) {
  return (
    <ForwardLink
      href={`/events?id=${event.id}`}
      className="anim-press block h-[125px] w-[200px] shrink-0 rounded-[10px] p-[5px] no-underline"
      style={{ background: "#181316" }}
      aria-label={ariaLabel}
    >
      <div className="relative h-[80px] w-full overflow-hidden rounded-t-[7px] bg-[#2a2427]">
        <SafeImage
          src={event.image}
          alt=""
          fill
          sizes="190px"
          className="object-cover"
          fallback={EVENT_PLACEHOLDER_IMAGE}
        />
        {event.isHot ? (
          <span className="anim-scale-in absolute top-[5px] left-[5px] rounded-[4px] bg-[#da2220] px-[6px] py-[3px] text-[10px] leading-none font-bold text-white">
            {hotLabel}
          </span>
        ) : null}
      </div>
      <h3 className="mt-[12px] truncate px-[10px] text-left text-[13px] leading-[15px] font-normal text-white">
        {event.title}
      </h3>
    </ForwardLink>
  );
}
