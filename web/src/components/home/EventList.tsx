import { EventCard } from "@/components/home/EventCard";
import { formatEventSchedule } from "@/lib/events/schedule";
import type { EventItem } from "@/lib/mock/events";
import type { Locale } from "@/i18n/config";

interface EventListProps {
  events: EventItem[];
  title: string;
  empty: string;
  hotLabel: string;
  locale: Locale;
  cardAria: (event: EventItem, schedule: string) => string;
}

/** Figma 279:181 近日活动: 20px title, then a horizontal row of event cards (gap 15px). */
export function EventList({
  events,
  title,
  empty,
  hotLabel,
  locale,
  cardAria,
}: EventListProps) {
  return (
    <section className="mt-[28px]" aria-labelledby="home-events-title">
      <h2
        id="home-events-title"
        className="px-[35px] text-[20px] leading-[23px] font-bold text-white"
      >
        {title}
      </h2>

      {events.length === 0 ? (
        <p className="mt-[15px] px-[35px] text-[13px] leading-none text-white/50">{empty}</p>
      ) : (
        <ul className="anim-stagger mt-[15px] flex gap-[15px] overflow-x-auto px-[16px] pb-[2px] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {events.map((event) => {
            const schedule = formatEventSchedule(event, locale);
            return (
              <li key={event.id} className="shrink-0">
                <EventCard
                  event={event}
                  hotLabel={hotLabel}
                  ariaLabel={cardAria(event, schedule)}
                />
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
