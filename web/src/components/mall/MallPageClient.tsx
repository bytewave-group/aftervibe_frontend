"use client";

import Image from "next/image";
import { useAuth } from "@/components/auth/AuthProvider";
import { useRequireAuth } from "@/components/auth/useRequireAuth";
import { AppDialog } from "@/components/ui/AppDialog";
import { SafeImage } from "@/components/media/SafeImage";
import { useLocale } from "@/i18n/locale-provider";
import { redeemMallPackage } from "@/lib/api/mall";
import type { MallData, MallPackage, MallPackageType } from "@/lib/mock/mall";
import { formatInteger } from "@/lib/format/datetime";
import { useMemo, useState } from "react";

type MallTab = "all" | "drinks" | "goods";

const TABS: { id: MallTab; labelKey: "mall.tabAll" | "mall.tabDrinks" | "mall.tabGoods" }[] = [
  { id: "all", labelKey: "mall.tabAll" },
  { id: "drinks", labelKey: "mall.tabDrinks" },
  { id: "goods", labelKey: "mall.tabGoods" },
];

function isDrink(type: MallPackageType): boolean {
  return type === "free_drink";
}

function matchesTab(pkg: MallPackage, tab: MallTab): boolean {
  if (tab === "all") {
    return true;
  }
  if (tab === "drinks") {
    return isDrink(pkg.type);
  }
  return !isDrink(pkg.type);
}

function formatPoints(value: number): string {
  return formatInteger(value);
}

/**
 * English overlay for the mall banner (non-zh locales). The banner art has 积分商店 / 利用积分换取好礼 baked in
 * on its right side; a dark-red panel that fades out to the left covers that text block, and the localised
 * title/subtitle sit on top. Positions are % of the 1176×504 art (title y 150–289, subtitle y 290–359).
 */
function MallBannerEn({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div
      className="pointer-events-none absolute right-0 bottom-0 flex flex-col items-center justify-center px-[6px]"
      style={{
        left: "34%",
        top: "23.5%",
        // Solid dark red (#1c0205, the banner's own backdrop tone) everywhere the baked Chinese text sits; fades
        // out only over the leftmost 9% (toward the gift) and the topmost 7% (under the VOXX CLUB logo).
        backgroundColor: "#1c0205",
        WebkitMaskImage:
          "linear-gradient(90deg, transparent 0%, #000 9%), linear-gradient(180deg, transparent 0%, #000 7%)",
        maskImage:
          "linear-gradient(90deg, transparent 0%, #000 9%), linear-gradient(180deg, transparent 0%, #000 7%)",
        WebkitMaskComposite: "source-in",
        maskComposite: "intersect",
      }}
    >
      <span
        className="text-center leading-none font-black whitespace-nowrap uppercase"
        style={{
          fontSize: "clamp(20px, 6.6vw, 29px)",
          padding: "0 14px 0 10px",
          fontFamily: 'Arial Black, "Arial Bold", Arial, sans-serif',
          fontStyle: "italic",
          backgroundImage: "linear-gradient(180deg, #fff4c2 0%, #f5c24a 48%, #b8741a 100%)",
          WebkitBackgroundClip: "text",
          backgroundClip: "text",
          color: "transparent",
          WebkitTextStroke: "1.2px #6b0a0c",
          filter: "drop-shadow(0 2px 0 #5a0507) drop-shadow(0 0 8px rgba(218,34,32,0.75))",
        }}
      >
        {title}
      </span>
      <span className="mt-[8px] flex items-center gap-[8px] text-center text-[12px] leading-none font-semibold whitespace-nowrap text-[#f6e3c4]">
        <span className="h-px w-[22px] bg-[linear-gradient(90deg,transparent,#f5c24a)]" />
        {subtitle}
        <span className="h-px w-[22px] bg-[linear-gradient(90deg,#f5c24a,transparent)]" />
      </span>
    </div>
  );
}

export function MallPageClient({ initialData }: { initialData: MallData }) {
  const { t, locale } = useLocale();
  const { isAuthed, customer } = useAuth();
  const requireAuth = useRequireAuth();
  const [data, setData] = useState(initialData);
  const [pendingRedeem, setPendingRedeem] = useState<MallPackage | null>(null);
  const [tab, setTab] = useState<MallTab>("all");
  const [selected, setSelected] = useState<MallPackage | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [heldSelected, setHeldSelected] = useState(selected);
  if (selected && heldSelected !== selected) {
    setHeldSelected(selected);
  }
  const dialogItem = selected ?? heldSelected ?? (isAuthed ? pendingRedeem : null);
  const dialogOpen = selected !== null || (isAuthed && pendingRedeem !== null);
  const displayPoints =
    isAuthed
      ? (customer?.reward_points != null
          ? Number(customer.reward_points) || 0
          : data.points)
      : 0;

  const visible = useMemo(
    () => data.packages.filter((pkg) => matchesTab(pkg, tab)),
    [data.packages, tab],
  );

  const nameOf = (pkg: MallPackage) =>
    pkg.nameKey ? t(`mall.items.${pkg.nameKey}`) : pkg.name;

  const confirmRedeem = async () => {
    const target = selected ?? pendingRedeem;
    if (!target || busy) {
      return;
    }
    if (!requireAuth("/mall")) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const result = await redeemMallPackage(data, target.id);
      setData((current) => ({
        ...current,
        points: result.points,
        packages: current.packages
          .map((item) =>
            item.id === target.id && item.stock != null
              ? { ...item, stock: item.stock - 1 }
              : item,
          )
          .filter((item) => item.stock == null || item.stock > 0),
      }));
      setSelected(null);
      setPendingRedeem(null);
      setMessage(t("mall.success"));
    } catch (err) {
      setError(
        err instanceof Error && err.message === "not_enough"
          ? t("mall.notEnough")
          : err instanceof Error && err.message
            ? err.message
            : t("mall.error"),
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="px-[24px] pb-8">
      {/* Figma 279:582 points bar: coin + balance on the left (the 获取积分 button has no feature yet). */}
      <section
        className="mt-[20px] flex h-[50px] items-center rounded-[10px] pr-[18px] pl-[18px]"
        style={{ background: "#181316" }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/mall-coin.webp"
          alt=""
          width={26}
          height={26}
          className="size-[26px] shrink-0 object-contain"
        />
        {isAuthed ? (
          <>
            <p className="ml-[20px] text-[24px] leading-none font-bold text-white tabular-nums">
              {formatPoints(displayPoints)}
            </p>
            <p className="ml-auto text-[12px] leading-[14px] text-[#a6a0a3]">{t("mall.remainingPoints")}</p>
          </>
        ) : (
          <button
            type="button"
            className="anim-press ml-auto text-[14px] leading-none font-bold text-white/80 underline decoration-white/30 underline-offset-4"
            onClick={() => requireAuth("/mall")}
          >
            {t("mall.loginToSeePoints")}
          </button>
        )}
      </section>

      {message ? (
        <p className="mt-4 text-center text-[13px] font-bold text-[#fda565]" role="status">
          {message}
        </p>
      ) : null}

      <div className="relative mt-[10px] aspect-[392/168] w-full overflow-hidden rounded-[10px]">
        <Image src="/images/voxx/mall-banner.webp" alt="" fill sizes="392px" className="object-cover" priority />
        {locale === "zh" ? null : <MallBannerEn title={t("mall.bannerTitle")} subtitle={t("mall.bannerSubtitle")} />}
      </div>

      <div className="mt-[10px] flex gap-4">
        {TABS.map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`anim-press h-[50px] flex-1 rounded-[5px] text-[15px] leading-[17px] font-bold text-white transition-colors duration-[var(--motion-base)] ease-[var(--ease-motion)] motion-reduce:transition-none ${
                active ? "bg-[#da2220]" : "bg-[#1e1e1e]"
              }`}
            >
              {t(item.labelKey)}
            </button>
          );
        })}
      </div>

      {visible.length === 0 ? (
        <p className="py-10 text-center text-[13px] text-white/50">{t("mall.empty")}</p>
      ) : (
        <ul className="anim-stagger mt-[20px] grid grid-cols-2 gap-x-4 gap-y-[20px]">
          {visible.map((pkg) => (
            <li key={pkg.id}>
              <button
                type="button"
                className="anim-press flex w-full flex-col items-center text-center"
                onClick={() => {
                  if (!requireAuth("/mall")) {
                    setPendingRedeem(pkg);
                    return;
                  }
                  setPendingRedeem(null);
                  setError(null);
                  setSelected(pkg);
                }}
              >
                <div
                  className="relative aspect-square w-full overflow-hidden rounded-[10px]"
                  style={{ background: "radial-gradient(circle at 50% 50%, #3a1216 0%, #181316 70%)" }}
                >
                  <SafeImage
                    src={pkg.image}
                    alt=""
                    fill
                    sizes="188px"
                    className="object-cover"
                  />
                </div>
                <p className="mt-[10px] w-full truncate text-[14px] leading-[16px] font-bold text-white">
                  {nameOf(pkg)}
                </p>
                <p className="mt-[6px] flex items-center justify-center gap-[15px] text-[16px] leading-[18px] text-white">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/images/mall-coin.webp" alt="" width={26} height={26} className="size-[26px] object-contain" />
                  {t(Number(pkg.pointsRequired) === 1 ? "mall.pointsUnitOne" : "mall.pointsUnit", { n: pkg.pointsRequired })}
                </p>
              </button>
            </li>
          ))}
        </ul>
      )}

      {dialogItem ? (
        <AppDialog
          open={dialogOpen}
          title={t("mall.confirmTitle")}
          onClose={() => {
            if (!busy) {
              setSelected(null);
              setPendingRedeem(null);
              setError(null);
            }
          }}
          footer={
            <div className="flex gap-3">
              <button
                type="button"
                disabled={busy}
                className="anim-press flex h-[44px] flex-1 items-center justify-center rounded-[10px] bg-white/10 text-[15px] font-bold text-white disabled:opacity-50"
                onClick={() => {
                  setSelected(null);
                  setPendingRedeem(null);
                }}
              >
                {t("common.cancel")}
              </button>
              <button
                type="button"
                disabled={busy || displayPoints < dialogItem.pointsRequired}
                className="anim-press anim-btn-shimmer flex h-[44px] flex-1 items-center justify-center rounded-[10px] bg-[#d01f25] text-[15px] font-bold text-white disabled:opacity-50"
                onClick={() => void confirmRedeem()}
              >
                {busy ? t("mall.redeeming") : t("common.confirm")}
              </button>
            </div>
          }
        >
          <p>
            {t("mall.confirmBody", {
              name: nameOf(dialogItem),
              points: dialogItem.pointsRequired,
            })}
          </p>
          <p className="mt-2 text-[13px] text-white/55">
            {dialogItem.descriptionKey
              ? t(`mall.itemDesc.${dialogItem.descriptionKey}`)
              : (dialogItem.description ?? "")}
          </p>
          {error ? (
            <p className="mt-3 text-[13px] font-bold text-[#f0454a]" role="alert">
              {error}
            </p>
          ) : null}
        </AppDialog>
      ) : null}
    </div>
  );
}
