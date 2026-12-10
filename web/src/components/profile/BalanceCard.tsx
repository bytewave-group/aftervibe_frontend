"use client";

import { CountUp } from "@/components/ui/CountUp";
import { useTranslations } from "@/i18n/locale-provider";
import Image from "next/image";
import { ForwardLink } from "@/components/navigation/ForwardLink";
import { type CustomerTier, tierTheme } from "@/components/profile/tier";

/**
 * Figma 279:501 钱包 card: 408×110 #211113 card with the coin artwork on the right (75%), diamond + 钱包 label,
 * balance in 20px bold and the red 充值 pill. The customer's tier stays visible as a chip next to the label.
 */
export function BalanceCard({ balance, tier = null }: { balance: number; tier?: CustomerTier | null }) {
  const t = useTranslations();
  const theme = tier ? tierTheme(tier) : null;

  return (
    <section
      className="anim-fade-up relative mx-[16px] mt-[25px] h-[110px] overflow-hidden rounded-[10px] [--stagger:1]"
      style={{ background: "#211113" }}
      data-tier-level={tier ? tier.level : undefined}
    >
      <div
        className="pointer-events-none absolute top-0 h-full opacity-75"
        style={{ left: "37.07%", width: "62.95%" }}
        aria-hidden="true"
      >
        <Image src="/images/voxx/wallet-art.png" alt="" fill sizes="257px" className="object-cover" />
      </div>

      <div className="relative z-10 flex h-full items-start justify-between pr-[25px] pl-[32px]">
        <div className="min-w-0 pt-[33px]">
          <div className="flex min-w-0 items-center gap-[10px]">
            <Image src="/images/voxx/rank-diamond.png" alt="" width={15} height={15} className="size-[15px]" />
            <h2 className="text-[14px] leading-none font-normal text-[#a6a0a3]">{t("profile.balance")}</h2>
            {tier && theme ? (
              <span
                className="flex h-[20px] max-w-[130px] min-w-0 items-center gap-1 rounded-full px-2 text-[10px] leading-none font-bold"
                style={{
                  background: theme.badgeBg,
                  border: `1px solid ${theme.badgeBorder}`,
                  color: theme.badgeText,
                }}
              >
                {tier.iconUrl ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img src={tier.iconUrl} alt="" width={12} height={12} className="object-contain" style={{ width: 12, height: 12 }} />
                ) : null}
                <span className="truncate">{tier.name}</span>
              </span>
            ) : null}
          </div>
          <p className="mt-[8px] ml-[-5px] text-[20px] leading-[23px] font-bold text-white tabular-nums">
            <CountUp value={balance} decimals={2} />
          </p>
        </div>
        <ForwardLink
          href="/recharge"
          className="anim-press mt-[40px] flex h-[30px] w-[80px] shrink-0 items-center justify-center rounded-[50px] text-[14px] leading-none font-bold text-white no-underline"
          style={{ backgroundImage: "linear-gradient(90deg, #da2220 0%, #ff263d 50%, #da2220 100%)" }}
        >
          {t("profile.recharge")}
        </ForwardLink>
      </div>
    </section>
  );
}
