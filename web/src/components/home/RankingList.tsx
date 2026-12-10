"use client";

import { RequireAuthTap } from "@/components/auth/RequireAuthTap";
import { SafeImage } from "@/components/media/SafeImage";
import { TierAvatar } from "@/components/profile/TierAvatar";
import { useTranslations } from "@/i18n/locale-provider";
import type { RankingListData } from "@/lib/mock/home";

/** Figma 279:127 rankings: 今夜神豪榜 header #DA2220, 魅力热度榜 header #FF263D, #181316 rows. */
const HEADER_BG: Record<RankingListData["variant"], string> = {
  wealth: "#da2220",
  charm: "#ff263d",
};

const METRIC_ICON: Record<RankingListData["metric"], string> = {
  diamond: "/images/voxx/rank-diamond.png",
  gift: "/images/voxx/rank-gift.png",
};

interface RankingListProps {
  data: RankingListData & { title: string };
  empty?: string;
}

export function RankingList({ data, empty }: RankingListProps) {
  const t = useTranslations();
  const metricIcon = METRIC_ICON[data.metric];
  const metricLabel = t(`home.metrics.${data.metric}`);

  return (
    <section className="w-full" aria-labelledby={`ranking-${data.id}-title`}>
      <div
        className="flex h-[50px] items-center justify-center rounded-t-[10px]"
        style={{ background: HEADER_BG[data.variant] }}
      >
        <h2
          id={`ranking-${data.id}-title`}
          className="text-[16px] leading-none font-bold text-white"
        >
          {data.title}
        </h2>
      </div>

      {data.entries.length === 0 ? (
        <p className="mt-[5px] bg-[#181316] py-[18px] text-center text-[13px] leading-none text-white/50">
          {empty}
        </p>
      ) : (
      <ol className="anim-stagger mt-[5px] flex flex-col gap-[5px]">
        {data.entries.map((entry) => (
          <li key={entry.id}>
            <RequireAuthTap
              href="/"
              className="flex h-[50px] w-full items-center bg-[#181316] pr-[24px] pl-[16px] text-left"
            >
              <span className="w-[9px] text-center text-[16px] leading-none font-bold text-white">
                {entry.rank}
              </span>

              {entry.tier ? (
                <div className="shrink-0" style={{ marginLeft: 13 }}>
                  <TierAvatar
                    avatar={entry.avatar || null}
                    tier={entry.tier}
                    size={35}
                    ringOutset={0}
                    plainRing={false}
                    emblem
                    imageClassName="object-cover"
                    objectPosition={
                      entry.objectPosition ?? (entry.avatarFit === "top" ? "50% 0%" : "50% 50%")
                    }
                  />
                </div>
              ) : (
              <div className="relative ml-[13px] size-[35px] shrink-0 overflow-hidden rounded-full bg-[#3a3a3a]">
                {entry.avatar ? (
                  <SafeImage
                    src={entry.avatar}
                    alt=""
                    fill
                    sizes="35px"
                    className="object-cover"
                    style={{
                      objectPosition:
                        entry.objectPosition ??
                        (entry.avatarFit === "top" ? "50% 0%" : "50% 50%"),
                    }}
                  />
                ) : null}
              </div>
              )}

              <span className="ml-[23px] min-w-0 flex-1 truncate text-[14px] leading-none font-normal text-white">
                {entry.name}
              </span>

              <span className="ml-auto flex shrink-0 items-center">
                <SafeImage
                  src={metricIcon}
                  alt={metricLabel}
                  width={16}
                  height={16}
                  className="mr-[27px] size-[16px] object-cover"
                />
                <span className="min-w-[47px] text-right text-[14px] leading-none font-bold text-white tabular-nums">
                  {entry.amount}
                </span>
              </span>
            </RequireAuthTap>
          </li>
        ))}
      </ol>
      )}
    </section>
  );
}
