"use client";

import { MotionBurst } from "@/components/motion/MotionBurst";
import { AppDialog } from "@/components/ui/AppDialog";
import { useLocale } from "@/i18n/locale-provider";
import { performSpin } from "@/lib/api/spin";
import {
  SLOT_ANGLE,
  SLOT_COUNT,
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
/** Height the header, title and text block need besides the wheel (px). */
const RIM_HEIGHT_RESERVE = 510;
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
    return t(one("spin.prizeCoins", prize.amount), { n: prize.amount });
  }
  if (prize.type === "points") {
    return t(one("spin.prizePoints", prize.amount), { n: prize.amount });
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
    // The dictionary does plain {var} substitution (no ICU plurals), so pick the singular key for 1.
    return t(one("spin.prizeSpinChances", prize.amount), {
      n: prize.amount,
    });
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

/** Wedge radius in the 329px wheel (Figma Ellipse 22–29). */
const WEDGE_R = WHEEL_SIZE / 2;

/** Point on the wheel at `deg` clockwise from the top. */
function wheelPoint(deg: number, r: number): string {
  const rad = (deg * Math.PI) / 180;
  return `${(WEDGE_R + r * Math.sin(rad)).toFixed(3)} ${(WEDGE_R - r * Math.cos(rad)).toFixed(3)}`;
}

/**
 * Figma 279:559 wedges: alternating red (#da2220 → #65000f) and dark (#65000f → #181316) radial fills with
 * a gold (#fad555 → #d56d0f) hairline. Wedge i is centred on i × SLOT_ANGLE so it stays under its prize label.
 */
function WheelWedges({ count }: { count: number }) {
  const n = Math.max(count, 1);
  const step = 360 / n;
  const grad = (id: string, from: string, to: string) => (
    <radialGradient id={id} cx={WEDGE_R} cy={WEDGE_R} r={WEDGE_R} gradientUnits="userSpaceOnUse">
      <stop stopColor={from} />
      <stop offset="1" stopColor={to} />
    </radialGradient>
  );
  return (
    <svg
      className="absolute inset-0 size-full"
      viewBox={`0 0 ${WHEEL_SIZE} ${WHEEL_SIZE}`}
      aria-hidden="true"
    >
      <defs>
        {grad("spin-wedge-red", "#da2220", "#65000f")}
        {grad("spin-wedge-dark", "#65000f", "#181316")}
        {grad("spin-wedge-gold", "#fad555", "#d56d0f")}
      </defs>
      {Array.from({ length: n }, (_, i) => {
        const from = i * step - step / 2;
        const to = i * step + step / 2;
        return (
          <path
            key={i}
            d={`M${WEDGE_R} ${WEDGE_R} L${wheelPoint(from, WEDGE_R)} A${WEDGE_R} ${WEDGE_R} 0 0 1 ${wheelPoint(to, WEDGE_R)} Z`}
            fill={i % 2 === 0 ? "url(#spin-wedge-red)" : "url(#spin-wedge-dark)"}
            stroke="url(#spin-wedge-gold)"
            strokeWidth={1}
          />
        );
      })}
    </svg>
  );
}

/** CJK hub labels (立即抽奖) break into two lines like Figma; Latin ones (Spin) stay on one. */
function hubLines(label: string): string[] {
  const chars = Array.from(label);
  if (chars.length > 2 && /[\u3400-\u9fff]/.test(label)) {
    const half = Math.ceil(chars.length / 2);
    return [chars.slice(0, half).join(""), chars.slice(half).join("")];
  }
  return [label];
}

/** English title art (non-zh locales): gold gradient "LUCKY SPIN" with a dark-red outline, glow and a small crown. */
function SpinTitleEn({ label }: { label: string }) {
  return (
    <div className="relative z-10 mt-[93px] flex h-[86px] w-[272px] flex-col items-center justify-end pb-[4px]">
      <svg
        viewBox="0 0 64 40"
        className="h-[26px] w-[42px]"
        aria-hidden="true"
        style={{ filter: "drop-shadow(0 0 6px rgba(255,180,60,0.55))" }}
      >
        <defs>
          <linearGradient id="spin-title-crown" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff4c2" />
            <stop offset="0.5" stopColor="#f5c24a" />
            <stop offset="1" stopColor="#b8741a" />
          </linearGradient>
        </defs>
        <path
          d="M6 30 L3 9 L18 20 L32 3 L46 20 L61 9 L58 30 Z"
          fill="url(#spin-title-crown)"
          stroke="#6b0a0c"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <rect x="6" y="31" width="52" height="6" rx="1.5" fill="url(#spin-title-crown)" stroke="#6b0a0c" strokeWidth="1.4" />
        <circle cx="32" cy="20" r="3.2" fill="#c0151a" stroke="#fff1b0" strokeWidth="0.8" />
      </svg>
      <span
        className="mt-[2px] text-center leading-none font-black tracking-[1px] whitespace-nowrap uppercase"
        style={{
          fontSize: 44,
          fontFamily: 'Arial Black, "Arial Bold", Arial, sans-serif',
          fontStyle: "italic",
          backgroundImage: "linear-gradient(180deg, #fff4c2 0%, #f5c24a 48%, #b8741a 100%)",
          WebkitBackgroundClip: "text",
          backgroundClip: "text",
          color: "transparent",
          WebkitTextStroke: "1.5px #6b0a0c",
          filter:
            "drop-shadow(0 2px 0 #5a0507) drop-shadow(0 0 8px rgba(218,34,32,0.75)) drop-shadow(0 0 16px rgba(245,194,74,0.35))",
        }}
      >
        {label}
      </span>
    </div>
  );
}

/**
 * The dictionary only substitutes {var} (no ICU plurals), so singular English forms live in "<key>One".
 * zh "One" keys repeat the plural text, so this is a no-op there.
 */
function one(key: string, n: number | string | null | undefined): string {
  return Number(n) === 1 ? `${key}One` : key;
}

export function SpinPageClient({ initialStatus }: { initialStatus: SpinStatus }) {
  const { t, locale } = useLocale();
  const [status, setStatus] = useState(initialStatus);
  const [spinning, setSpinning] = useState(false);
  // Starts half a slot round so the wedge seams rest on the vertical like Figma; the spin maths only
  // uses rotation modulo 360, so landing is unaffected.
  const [rotation, setRotation] = useState(SLOT_ANGLE / 2);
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

  const capped = status.paidSpinsRemaining === 0;
  /** What the hub spends: a free spin, else the first affordable paid option (points before diamonds). */
  const hubPay: "coins" | "points" | null | undefined =
    status.chances > 0
      ? undefined
      : paidOptions.length === 0 || capped
        ? null
        : (["points", "coins"] as const).find((type) => paidOptions.includes(type) && canAfford(type)) ?? null;
  const hubDisabled = spinning || hubPay === null;
  const hubStatus = spinning
    ? t("spin.spinning")
    : status.chances > 0
      ? null
      : paidOptions.length === 0
        ? t("spin.unavailable")
        : capped
          ? t(one("spin.paidCap", 0), { n: 0 })
          : hubPay === null
            ? status.cost.points != null
              ? t("spin.notEnoughPoints")
              : t("spin.notEnoughCoins")
            : null;
  const hubText = hubLines(t("spin.hub"));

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
      {locale === "zh" ? (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src="/images/voxx/spin-title.webp"
          alt=""
          width={272}
          height={86}
          className="relative z-10 mt-[93px] h-auto w-[272px]"
        />
      ) : (
        <SpinTitleEn label={t("spin.titleArt")} />
      )}

      <div className="relative z-10 mt-[51px] flex w-full items-center justify-center">
        <div
          className="relative shrink-0"
          ref={rimRef}
          data-spin-rim
          style={{
            // One square for every wheel layer. Shrinks with the screen width and, on short screens,
            // with the height so the pill and text below stay in view.
            width: `min(100%, ${RIM_SIZE}px, max(${RIM_MIN}px, calc(100dvh - ${RIM_HEIGHT_RESERVE}px)))`,
            aspectRatio: "1 / 1",
          }}
        >
          <div
            className="absolute overflow-hidden rounded-full"
            style={{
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
            <WheelWedges count={status.prizes.length || SLOT_COUNT} />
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
                    className="absolute left-1/2 flex flex-col items-center text-center leading-tight font-semibold text-white/85 [text-shadow:0_1px_2px_rgba(0,0,0,0.7)]"
                    style={{
                      top: `${50 - LABEL_RADIUS * 100}%`,
                      width: cq(76),
                      fontSize: cq(10),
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
                        style={{ width: cq(24), height: cq(24) }}
                      />
                    ) : prize.type === "coins" ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src="/images/diamond.png"
                        alt=""
                        width={22}
                        height={22}
                        className="mb-0.5 object-contain"
                        style={{ width: cq(20), height: cq(20) }}
                      />
                    ) : null}
                    {prizeLabel(t, prize)}
                  </span>
                </span>
              );
            })}
          </div>

          {/* Figma 279:580: rim, lights and the pointer in one layer above the wheel, so the pointer tip is never covered. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/voxx/spin-rim-pin.webp"
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 size-full"
          />

          {/* Hub (Figma 立即抽奖 disc): the spin trigger. Red disc, gold rim; sits over the baked hub art. */}
          <button
            type="button"
            disabled={hubDisabled}
            onClick={() => void runSpin(hubPay)}
            aria-label={hubStatus ?? t("spin.hub")}
            className="anim-press absolute top-1/2 left-1/2 z-30 flex items-center justify-center rounded-full disabled:brightness-75 disabled:saturate-50"
            style={{
              transform: "translate(-50%, -50%)",
              width: cq(84),
              height: cq(84),
              padding: cq(6),
              background: "linear-gradient(180deg, #ffe58f 0%, #f5b02a 45%, #c9700c 100%)",
              boxShadow: "0 2px 8px rgba(0,0,0,0.55), 0 0 10px rgba(255,170,40,0.35)",
            }}
          >
            <span
              className="flex size-full flex-col items-center justify-center rounded-full text-center font-bold text-[#f8ecd2]"
              style={{
                background:
                  "radial-gradient(circle at 50% 28%, #e0302a 0%, #b3151a 45%, #6f070b 100%)",
                boxShadow: "inset 0 0 0 1.5px rgba(120,10,10,0.9), inset 0 2px 5px rgba(255,160,120,0.35)",
                fontSize: cq(15),
                lineHeight: 1.1,
                textShadow: "0 1px 2px rgba(0,0,0,0.65)",
              }}
            >
              {hubText.map((line) => (
                <span key={line}>{line}</span>
              ))}
            </span>
          </button>
        </div>
      </div>

      <div className="relative z-10 mt-[clamp(24px,calc(100dvh-835px),143px)] w-full text-center">
        {/* Figma 279:999 剩余积分 pill. */}
        <div
          className="flex h-[60px] w-full items-center rounded-[100px] border border-solid border-[#da2220] pr-[25px] pl-[25px] text-left"
          style={{ backgroundImage: "linear-gradient(161.737deg, #181316 42.68%, #65000f 103.09%)" }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/mall-coin.webp" alt="" width={26} height={26} className="size-[26px] shrink-0 object-contain" />
          <span className="ml-[15px] text-[14px] leading-none text-white">{t("mall.remainingPoints")}</span>
          <span className="ml-[25px] text-[20px] leading-none font-bold text-white tabular-nums">
            {status.rewardPoints.toLocaleString("en-US")}
          </span>
        </div>
        {status.cost.points != null ? (
          <p className="mt-[15px] text-[20px] leading-[23px] font-bold text-white">
            {t(one("spin.costPoints", status.cost.points), { n: status.cost.points })}
          </p>
        ) : null}
        {status.cost.coins != null ? (
          <p
            className={`text-[16px] leading-none font-bold text-white ${
              status.cost.points != null ? "mt-1.5 text-[13px] text-white/85" : "mt-[15px]"
            }`}
          >
            {t(one("spin.costCoins", status.cost.coins), { n: status.cost.coins })}
          </p>
        ) : null}
        <p className="mt-[10px] text-[14px] leading-none text-white">
          {status.dailyChances > 0
            ? t(
                one(
                  status.freeSpinPeriod === "weekly"
                    ? "spin.freeWeekly"
                    : "spin.freeDaily",
                  status.dailyChances,
                ),
                { n: status.dailyChances },
              )
            : t(
                status.freeSpinPeriod === "weekly"
                  ? "spin.chancesZeroWeekly"
                  : "spin.chancesZero",
              )}
        </p>
        {/* Not in Figma but functional: why the hub is inactive, and the next free spin countdown. */}
        {hubStatus && !spinning ? (
          <p className="mt-3 text-[12px] leading-none text-white/70" role="status">
            {hubStatus}
          </p>
        ) : null}
        {status.chances <= 0 && status.nextSpinSeconds > 0 ? (
          <p className="mt-2 text-[12px] leading-none text-white/70">
            {t("spin.nextFree")} {formatCountdown(status.nextSpinSeconds)}
          </p>
        ) : null}
        {status.paidSpinsRemaining != null && status.chances <= 0 && status.paidSpinsRemaining > 0 ? (
          <p className="mt-2 text-[12px] leading-none text-white/70">
            {t(one("spin.paidCap", status.paidSpinsRemaining), { n: status.paidSpinsRemaining })}
          </p>
        ) : null}
      </div>

      {error ? (
        <p className="mt-3 text-center text-[13px] font-bold text-[#ffd0d0]" role="alert">
          {error}
        </p>
      ) : null}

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
