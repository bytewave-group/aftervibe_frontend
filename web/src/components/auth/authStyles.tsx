import type { CSSProperties } from "react";

/** Figma 279:44 注册 field: 50px, #181316, 1px #da2220 border, radius 8. */
export const AUTH_FIELD_BOX =
  "relative flex h-[50px] w-full items-center rounded-[8px] border border-solid border-[#da2220] bg-[#181316]";

/** Text input inside an AUTH_FIELD_BOX: text starts at 51px (icon column on the left). */
export const AUTH_INPUT =
  "h-full min-w-0 flex-1 bg-transparent pr-4 pl-[51px] text-[15px] text-white outline-none placeholder:text-[#565656]";

export const AUTH_SUBMIT_CLASS =
  "anim-press anim-btn-shimmer mt-[20px] flex h-[55px] w-full items-center justify-center rounded-[8px] text-[16px] leading-none font-normal text-white disabled:opacity-70";

export const AUTH_SUBMIT_STYLE: CSSProperties = {
  backgroundImage: "linear-gradient(90deg, #da2220 0%, #ff263d 50%, #da2220 100%)",
};

export type AuthIconName = "user" | "lock" | "phone" | "sms";

const ICON_SIZE: Record<AuthIconName, [number, number]> = {
  user: [15, 15],
  lock: [15, 18],
  phone: [17, 17],
  sms: [15, 15],
};

/** Field glyph centred on x=24 of the field (Figma: icon column at left 32 of the 440 frame). */
export function AuthFieldIcon({ name }: { name: AuthIconName }) {
  const [w, h] = ICON_SIZE[name];
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/images/voxx/auth-${name}.svg`}
      alt=""
      width={w}
      height={h}
      aria-hidden="true"
      className="pointer-events-none absolute top-1/2 left-[24px] -translate-x-1/2 -translate-y-1/2"
    />
  );
}
