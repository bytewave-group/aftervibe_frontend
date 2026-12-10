"use client";

import { useAuth } from "@/components/auth/AuthProvider";
import { CheckinHost } from "@/components/checkin/CheckinHost";
import { BannerCarousel } from "@/components/home/BannerCarousel";
import { EventList } from "@/components/home/EventList";
import { HomeMePane } from "@/components/home/HomeMePane";
import { Marquee } from "@/components/home/Marquee";
import { QuickActions } from "@/components/home/QuickActions";
import { RankingList } from "@/components/home/RankingList";
import { RankingsHost } from "@/components/home/RankingsHost";
import { TopBar } from "@/components/home/TopBar";
import { PageMain } from "@/components/layout/AppShell";
import { HomeTabs } from "@/components/layout/HomeTabs";
import { HomeBodySkeleton, HomeTopBarSkeleton } from "@/components/navigation/PageSkeletons";
import { useLocale, useTranslations } from "@/i18n/locale-provider";
import { loadEventsClient } from "@/lib/api/events-client";
import { loadHomeClient } from "@/lib/api/home-client";
import type { EventItem } from "@/lib/mock/events";
import type { HomeData } from "@/lib/mock/home";
import { useEffect, useState, type ReactNode } from "react";

const HOME_LOAD_TIMEOUT_MS = 20000;

/** Figma 279:127 background: club photo (image 14) faded out by the image 13 mask, 40% → 0 by mid-screen. */
function HomeBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-0"
      style={{
        aspectRatio: "439 / 780",
        backgroundImage: "url(/images/voxx/home-bg.webp)",
        backgroundSize: "cover",
        backgroundPosition: "center",
        WebkitMaskImage: "url(/images/voxx/home-bg-mask.svg)",
        maskImage: "url(/images/voxx/home-bg-mask.svg)",
        WebkitMaskSize: "100% 100%",
        maskSize: "100% 100%",
        WebkitMaskRepeat: "no-repeat",
        maskRepeat: "no-repeat",
      }}
    />
  );
}

function useHomeContent(home: HomeData) {
  const t = useTranslations();

  const marqueeEmpty = t("home.marqueeEmpty");
  const marqueeName = (id: string) =>
    home.marqueeItems.find((item) => item.id === id)?.name || marqueeEmpty;
  const marqueeItems = [
    {
      id: "wealth-leader",
      label: t("home.marqueeWealth"),
      name: marqueeName("wealth-leader"),
      nameColor: "gold" as const,
    },
    {
      id: "charm-leader",
      label: t("home.marqueeCharm"),
      name: marqueeName("charm-leader"),
      nameColor: "pink" as const,
    },
  ];
  const rankings = home.rankings.map((ranking) => ({
    ...ranking,
    title: t(`home.rankings.${ranking.id}`),
  }));
  const emptyRankings = t("home.rankings.empty");

  const rankingLists = (gap: number) => (
    <div className="flex flex-col" style={{ gap }}>
      {rankings.map((ranking) => (
        <RankingList key={ranking.id} data={ranking} empty={emptyRankings} />
      ))}
    </div>
  );

  return {
    marquee: <Marquee prefix={t("home.marqueePrefix")} items={marqueeItems} />,
    rankingLists,
  };
}

function HomeBody({
  home,
  events,
  rankings,
}: {
  home: HomeData;
  events: EventItem[];
  rankings: ReactNode;
}) {
  const t = useTranslations();
  const { locale } = useLocale();

  const banners = home.banners.map((banner) => ({
    ...banner,
    alt: t("home.bannerAlt"),
  }));
  const quickActions = home.quickActions.map((action) => ({
    ...action,
    label: t(`home.actions.${action.id}`),
  }));

  return (
    <div className="anim-content-fade">
      <BannerCarousel banners={banners} />
      <QuickActions actions={quickActions} ariaLabel={t("home.quickActionsAria")} />
      <EventList
        events={events}
        title={t("home.events.title")}
        empty={t("home.events.empty")}
        hotLabel={t("home.events.hot")}
        locale={locale}
        cardAria={(event, schedule) =>
          t("home.events.cardAria", { title: event.title, schedule })
        }
      />
      <section className="mt-[23px] px-[24px]" aria-label={t("home.rankings.title")}>
        {rankings}
      </section>
    </div>
  );
}

function LoadedHome({ home, events }: { home: HomeData; events: EventItem[] }) {
  const { marquee, rankingLists } = useHomeContent(home);

  return (
    <RankingsHost lists={rankingLists(15)}>
      <CheckinHost>
        <TopBar marquee={marquee} />
        <PageMain>
          <HomeBody home={home} events={events} rankings={rankingLists(20)} />
        </PageMain>
      </CheckinHost>
    </RankingsHost>
  );
}

export function HomeScreen() {
  const { isAuthed } = useAuth();
  const t = useTranslations();
  const [home, setHome] = useState<HomeData | null>(null);
  const [events, setEvents] = useState<EventItem[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    // fetch() has no timeout: a request that never answers (flaky network,
    // blocker, proxy) would leave the skeleton up forever. Give up after
    // HOME_LOAD_TIMEOUT_MS and offer a reload instead.
    const stall = window.setTimeout(() => {
      if (!cancelled) setFailed(true);
    }, HOME_LOAD_TIMEOUT_MS);
    void Promise.all([loadHomeClient(), loadEventsClient()])
      .then(([nextHome, nextEvents]) => {
        if (cancelled) return;
        window.clearTimeout(stall);
        setFailed(false);
        setHome(nextHome);
        setEvents(nextEvents);
      })
      .catch(() => {
        window.clearTimeout(stall);
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
      window.clearTimeout(stall);
    };
  }, [isAuthed]);

  return (
    <HomeTabs
      home={
        failed && !(home && events) ? (
          <div className="flex flex-col items-center gap-4 px-6 pt-16 text-center">
            <p className="text-[16px] leading-snug font-bold text-white">{t("common.pageError")}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-full bg-[#d01f25] px-7 py-2 text-[15px] font-bold text-white"
            >
              {t("common.retry")}
            </button>
          </div>
        ) : (
          <>
            <HomeBackdrop />
            {home && events ? (
              <LoadedHome home={home} events={events} />
            ) : (
              <>
                <HomeTopBarSkeleton />
                <PageMain>
                  <HomeBodySkeleton />
                </PageMain>
              </>
            )}
          </>
        )
      }
      profile={<HomeMePane />}
    />
  );
}
