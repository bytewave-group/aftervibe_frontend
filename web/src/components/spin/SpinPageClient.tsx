"use client";

import { MotionBurst } from "@/components/motion/MotionBurst";
import { AppDialog } from "@/components/ui/AppDialog";
import { useTranslations } from "@/i18n/locale-provider";
import { performSpin } from "@/lib/api/spin";
import {
  SLOT_ANGLE,
  SPIN_DURATION_MS,
  type SpinPrize,
  type SpinResult,
  type SpinStatus,
} from "@/lib/mock/spin";
import { useEffect, useLayoutEffect, useState, useSyncExternalStore } from "react";

/** Figma 279:559: 329px wheel inside the 355px light rim. */
const WHEEL_SIZE = 329;
const RIM_SIZE = 355;
/** Smallest wheel on very short screens (px). */
const RIM_MIN = 200;
/** Height the header, title, text block and button need besides the wheel (px). */
const RIM_HEIGHT_RESERVE = 340;
/** Prize label centre, as a fraction of the wheel size from its centre. */
const LABEL_RADIUS = 0.32;

/**
 * Design px (at the full 348px rim) → px at the measured rim size, so every layer scales together.
 * Not `cqw`: container query units need Safari 16+, and on iOS 15 every size using them was
 * dropped (giant pointer, collapsed hub, missing lights, oversized labels).
 */
function scaleToRim(px: number, rimPx: number): string {
  return `${Math.round((px / RIM_SIZE) * rimPx * 100) / 100}px`;
}

/** Rendered rim width in px (layout size, ignores transforms); RIM_SIZE until measured. */
function useRimSize(): [(node: HTMLDivElement | null) => void, number] {
  const [node, setNode] = useState<HTMLDivElement | null>(null);
  const [size, setSize] = useState(RIM_SIZE);
  useLayoutEffect(() => {
    if (!node) return;
    const update = () => {
      if (node.offsetWidth > 0) setSize(node.offsetWidth);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => observer.disconnect();
  }, [node]);
  return [setNode, size];
}

/** Design px (at the full 348px rim) → percentage of the rim. */
function pct(px: number): string {
  return `${(px / RIM_SIZE) * 100}%`;
}

function prizeLabel(
  t: (key: string, vars?: Record<string, string | number>) => string,
  prize: SpinPrize,
  resolved = false,
): string {
  const min = prize.amountMin;
  const max = prize.amountMax;
  const showRange =
    !resolved &&
    min != null &&
    max != null &&
    Number(min) !== Number(max);

  if (showRange) {
    if (prize.type === "coins") {
      return t("spin.prizeRangeCoins", { min, max });
    }
    if (prize.type === "points") {
      return t("spin.prizeRangePoints", { min, max });
    }
  }

  if (prize.type === "coins") {
    return t("spin.prizeCoins", { n: prize.amount });
  }
  if (prize.type === "points") {
    return t("spin.prizePoints", { n: prize.amount });
  }
  if (prize.type === "none") {
    return prize.label || t("spin.prizeNone");
  }
  if (prize.type === "reward_package") {
    return t("spin.prizePackage", {
      name: prize.package?.name || prize.label || "",
    });
  }
  if (prize.type === "spin_chances") {
    return t("spin.prizeSpinChances", { n: prize.amount });
  }
  return prize.label || prize.package?.name || String(prize.amount);
}

function formatCountdown(totalSeconds: number): string {
  const seconds = Math.max(0, totalSeconds);
  const pad = (value: number) => String(value).padStart(2, "0");
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds % 60)}`;
}

function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(
    (onStoreChange) => {
      const media = window.matchMedia("(prefers-reduced-motion: reduce)");
      media.addEventListener("change", onStoreChange);
      return () => media.removeEventListener("change", onStoreChange);
    },
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  );
}

const btnClass =
  "anim-press anim-btn-shimmer flex h-[50px] w-full items-center justify-center rounded-[37px] bg-[linear-gradient(90deg,#da2220_0%,#ff263d_50%,#da2220_100%)] text-[18px] leading-none font-bold text-white disabled:opacity-50";

/** Placeholder swapped for the emphasised count inside the translated free-spin line. */
const CHANCE_SLOT = "\u0001";

/** Free-spin line with the highlight on the glyphs (gold/white gradient text + red glow), not a band. */
function FreeChanceText({ text, n }: { text: string; n: number }) {
  const slot = text.indexOf(CHANCE_SLOT);
  return (
    <span className="spin-chance-text">
      {slot < 0 ? (
        text
      ) : (
        <>
          {text.slice(0, slot)}
          <span className="spin-chance-num">{n}</span>
          {text.slice(slot + CHANCE_SLOT.length)}
        </>
      )}
    </span>
  );
}

export function SpinPageClient({ initialStatus }: { initialStatus: SpinStatus }) {
  const t = useTranslations();
  const [status, setStatus] = useState(initialStatus);
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [result, setResult] = useState<SpinResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [heldResult, setHeldResult] = useState<SpinResult | null>(result);
  if (result && heldResult !== result) {
    setHeldResult(result);
  }
  const dialogResult = result ?? heldResult;
  const reduceMotion = usePrefersReducedMotion();
  const [rimRef, rimPx] = useRimSize();
  const cq = (px: number) => scaleToRim(px, rimPx);

  useEffect(() => {
    if (status.nextSpinSeconds <= 0) {
      return;
    }
    const timer = window.setTimeout(() => {
      setStatus((current) => ({
        ...current,
        nextSpinSeconds: Math.max(0, current.nextSpinSeconds - 1),
      }));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [status.nextSpinSeconds]);

  const paidOptions = (["coins", "points"] as const).filter(
    (type) => status.cost[type] != null,
  );
  const canAfford = (type: "coins" | "points") =>
    type === "coins"
      ? status.balance >= (status.cost.coins ?? 0)
      : status.rewardPoints >= (status.cost.points ?? 0);

  const runSpin = async (payWith?: "coins" | "points" | null) => {
    if (spinning) {
      return;
    }
    setSpinning(true);
    setError(null);
    setResult(null);

    try {
      const next = await performSpin(status, payWith);
      const duration = reduceMotion ? 200 : SPIN_DURATION_MS;

      setRotation((prev) => {
        const current = ((prev % 360) + 360) % 360;
        const target = (360 - next.prizeIndex * SLOT_ANGLE) % 360;
        return prev + 1440 + ((target - current + 360) % 360);
      });

      window.setTimeout(() => {
        setStatus((current) => ({
          ...current,
          chances: next.chances,
          balance: next.balance,
          rewardPoints: next.rewardPoints,
          paidSpinsRemaining: next.paidSpinsRemaining ?? current.paidSpinsRemaining,
          nextSpinSeconds: next.chances > 0 ? 0 : current.nextSpinSeconds || 1,
        }));
        setResult(next);
        setSpinning(false);
      }, duration);
    } catch (err) {
      setError(
        err instanceof Error && err.message ? err.message : t("spin.error"),
      );
      setSpinning(false);
    }
  };

  return (
    <div className="relative flex flex-col items-center px-[16px] pb-8">
      {/* Figma 279:559 stage photo behind the whole screen. */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-y-0 left-1/2 z-0 w-full max-w-[440px] -translate-x-1/2"
        style={{
          backgroundColor: "#000",
          backgroundImage: "url(/images/voxx/spin-bg.webp)",
          backgroundSize: "cover",
          backgroundPosition: "center top",
        }}
      />
      <h2 className="sr-only">{t("spin.tagline")}</h2>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/voxx/spin-title.webp"
        alt=""
        width={272}
        height={86}
        className="relative z-10 mt-[4px] h-auto w-[272px]"
      />

      <div className="relative z-10 mt-[20px] flex w-full items-center justify-center">
      <div
        className="relative shrink-0"
        ref={rimRef}
        data-spin-rim
        style={{
          // One square for every wheel layer. Shrinks with the screen width and, on short screens,
          // with the height so the text and 转起来 button below stay in view.
          width: `min(100%, ${RIM_SIZE}px, max(${RIM_MIN}px, calc(100dvh - ${RIM_HEIGHT_RESERVE}px)))`,
          aspectRatio: "1 / 1",
        }}
      >
        <div
          className="absolute overflow-hidden rounded-full"
          style={{
            // Figma wedges (Ellipse 22–29): #da2220 → #65000f radial fill, gold #fad555 dividers.
            backgroundImage:
              "repeating-conic-gradient(from -22.5deg, #fad555 0deg 0.9deg, transparent 0.9deg 45deg), radial-gradient(circle at 50% 50%, #da2220 0%, #65000f 100%)",
            boxShadow: "inset 0 0 0 1px #fad555",
            width: pct(WHEEL_SIZE),
            height: pct(WHEEL_SIZE),
            left: pct((RIM_SIZE - WHEEL_SIZE) / 2),
            top: pct((RIM_SIZE - WHEEL_SIZE) / 2),
            transform: `rotate(${rotation}deg)`,
            transition: spinning
              ? `transform ${(reduceMotion ? 200 : SPIN_DURATION_MS) / 1000}s cubic-bezier(0.08, 0.85, 0.12, 1)`
              : "none",
          }}
        >
          {status.prizes.map((prize, index) => {
            const angle = index * SLOT_ANGLE;
            const image = prize.package?.image;
            return (
              <span
                key={`${prize.type}-${prize.amount}-${index}`}
                className="absolute inset-0"
                style={{ transform: `rotate(${angle}deg)` }}
              >
                <span
                  className="absolute left-1/2 flex flex-col items-center text-center leading-tight font-bold text-white [text-shadow:0_1px_3px_rgba(0,0,0,0.55)]"
                  style={{
                    top: `${50 - LABEL_RADIUS * 100}%`,
                    width: cq(76),
                    fontSize: cq(11),
                    transform: "translate(-50%, -50%)",
                  }}
                >
                  {image ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={image}
                      alt=""
                      width={28}
                      height={28}
                      className="mb-0.5 object-contain"
                      style={{ width: cq(28), height: cq(28) }}
                    />
                  ) : prize.type === "coins" ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src="/images/diamond.png"
                      alt=""
                      width={22}
                      height={22}
                      className="mb-0.5 object-contain"
                      style={{ width: cq(22), height: cq(22) }}
                    />
                  ) : null}
                  {prizeLabel(t, prize)}
                </span>
              </span>
            );
          })}
        </div>

        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/voxx/spin-rim.webp"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 size-full"
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/voxx/spin-pin.webp"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute top-0 z-20"
          style={{ left: "43.06%", width: "13.88%", height: "15.95%" }}
        />

        <div
          className="absolute top-1/2 left-1/2 z-20 flex items-center justify-center rounded-full"
          style={{
            transform: "translate(-50%, -50%)",
            width: cq(64),
            height: cq(64),
            background: "radial-gradient(circle at 50% 40%, #da2220 0%, #65000f 100%)",
            boxShadow: `0 0 0 ${cq(4)} #fad555, 0 4px 14px rgba(0,0,0,0.5)`,
          }}
        >
          <span
            className="text-center leading-tight font-bold text-white [text-shadow:0_1px_2px_rgba(0,0,0,0.4)]"
            style={{ fontSize: cq(15) }}
          >
            {t("spin.hub")}
          </span>
        </div>
      </div>
      </div>

      <div className="relative z-10 mt-[24px] w-full text-center">
        {/* Figma 279:999 剩余积分 pill. */}
        <div className="flex h-[60px] w-full items-center rounded-[100px] border border-solid border-[#da2220] bg-black/40 pr-[25px] pl-[25px] text-left">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/mall-coin.webp" alt="" width={26} height={26} className="size-[26px] shrink-0 object-contain" />
          <span className="ml-[15px] text-[14px] leading-none text-white">{t("mall.remainingPoints")}</span>
          <span className="ml-[20px] text-[20px] leading-none font-bold text-white tabular-nums">
            {status.rewardPoints.toLocaleString("en-US")}
          </span>
          <span className="ml-auto text-[12px] leading-none text-[#a6a0a3]">{t("spin.myCoins", { n: status.balance })}</span>
        </div>
        {status.cost.points != null ? (
          <p className="mt-[15px] text-[20px] leading-[23px] font-bold text-white">
            {t("spin.costPoints", { n: status.cost.points })}
          </p>
        ) : null}
        {status.cost.coins != null ? (
          <p
            className={`text-[16px] leading-none font-bold text-white ${
              status.cost.points != null ? "mt-1.5 text-[13px] text-white/85" : ""
            }`}
          >
            {t("spin.costCoins", { n: status.cost.coins })}
          </p>
        ) : null}
        <p className="mt-[10px] text-[14px] leading-none text-white">
          {status.dailyChances > 0
            ? t(
                status.freeSpinPeriod === "weekly"
                  ? "spin.freeWeekly"
                  : "spin.freeDaily",
                { n: status.dailyChances },
              )
            : t(
                status.freeSpinPeriod === "weekly"
                  ? "spin.chancesZeroWeekly"
                  : "spin.chancesZero",
              )}
        </p>
        {status.chances > 0 ? (
          <p className="mt-3 text-[13px] leading-none font-bold text-white">
            <FreeChanceText
              text={t(
                status.freeSpinPeriod === "weekly"
                  ? "spin.chancesWeekly"
                  : "spin.chances",
                { n: CHANCE_SLOT },
              )}
              n={status.chances}
            />
          </p>
        ) : status.nextSpinSeconds > 0 ? (
          <p className="mt-3 text-[13px] leading-none text-white/80">
            {t("spin.nextFree")} {formatCountdown(status.nextSpinSeconds)}
          </p>
        ) : null}
        {status.paidSpinsRemaining != null && status.chances <= 0 ? (
          <p className="mt-2 text-[12px] leading-none text-white/70">
            {t("spin.paidCap", { n: status.paidSpinsRemaining })}
          </p>
        ) : null}
      </div>

      {error ? (
        <p className="mt-3 text-center text-[13px] font-bold text-[#ffd0d0]" role="alert">
          {error}
        </p>
      ) : null}

      <div className="relative z-10 mt-[16px] flex w-full flex-col gap-3">
        {status.chances > 0 || paidOptions.length === 0 ? (
          <button
            type="button"
            disabled={spinning || status.chances <= 0}
            onClick={() => void runSpin()}
            className={btnClass}
          >
            {spinning
              ? t("spin.spinning")
              : status.chances > 0
                ? t("spin.go")
                : t("spin.unavailable")}
          </button>
        ) : (
          paidOptions.map((type) => {
            const enough = canAfford(type);
            const paidCapped = status.paidSpinsRemaining === 0;
            const label = paidCapped
              ? t("spin.paidCap", { n: 0 })
              : !enough
                ? type === "coins"
                  ? t("spin.notEnoughCoins")
                  : t("spin.notEnoughPoints")
                : paidOptions.length === 1
                  ? t("spin.go")
                  : type === "coins"
                    ? t("spin.spinPaidCoins", { n: status.cost.coins ?? 0 })
                    : t("spin.spinPaidPoints", { n: status.cost.points ?? 0 });
            return (
              <button
                key={type}
                type="button"
                disabled={spinning || !enough || paidCapped}
                onClick={() => void runSpin(type)}
                className={btnClass}
              >
                {spinning ? t("spin.spinning") : label}
              </button>
            );
          })
        )}
      </div>

      {dialogResult ? (
        <AppDialog
          open={result !== null}
          title={t("spin.resultTitle")}
          onClose={() => setResult(null)}
          footer={
            <button
              type="button"
              className={btnClass}
              onClick={() => setResult(null)}
            >
              {t("spin.resultClose")}
            </button>
          }
        >
          <div className="relative py-4">
            <MotionBurst variant="confetti" />
            {dialogResult.prize.package?.image ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={dialogResult.prize.package.image}
                alt=""
                width={64}
                height={64}
                className="anim-scale-in relative z-10 mx-auto mb-3 size-16 object-contain"
              />
            ) : null}
            <p className="anim-scale-in relative z-10 text-center text-[28px] leading-none font-bold text-[#fda565]">
              {prizeLabel(t, dialogResult.prize, true)}
            </p>
          </div>
        </AppDialog>
      ) : null}
    </div>
  );
}
