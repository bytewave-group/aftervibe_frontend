"use client";

import { GuardedLink } from "@/components/auth/GuardedLink";
import { LanguageDialog } from "@/components/ui/LanguageDialog";
import { useLocale } from "@/i18n/locale-provider";
import { useState } from "react";

interface MenuIcon {
  src: string;
  width: number;
  height: number;
}

/** Figma 279:546–549 更多功能 icons (25px); received / edit keep the app's own glyphs (no Figma counterpart). */
const icons: Record<string, MenuIcon> = {
  language: { src: "/images/voxx/icon-language.png", width: 25, height: 25 },
  history: { src: "/images/voxx/icon-history.png", width: 25, height: 25 },
  received: { src: "/images/icon-gift-received.svg", width: 25, height: 25 },
  edit: { src: "/images/icon-edit.svg", width: 23, height: 23 },
};

const ITEM_CLASS =
  "anim-press flex w-full flex-col items-center bg-transparent p-0 no-underline";
const LABEL_CLASS = "mt-[21px] text-[14px] leading-none font-normal whitespace-nowrap text-[#a6a0a3]";

function ItemIcon({ icon }: { icon: MenuIcon }) {
  return (
    <span className="flex h-[25px] items-center justify-center">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={icon.src} alt="" width={icon.width} height={icon.height} />
    </span>
  );
}

export function ProfileSettings() {
  const { locale, t, isPending } = useLocale();
  const [open, setOpen] = useState(false);

  return (
    <section className="anim-fade-up mt-[30px] [--stagger:2]">
      <h2 className="text-center text-[20px] leading-[23px] font-bold text-white">
        {t("profile.other")}
      </h2>
      <ul className="anim-stagger mt-[20px] grid grid-cols-4 px-[16px]">
        <li>
          <button
            type="button"
            className={ITEM_CLASS}
            disabled={isPending}
            aria-label={`${t("profile.changeLanguage")}: ${t(`languages.${locale}`)}`}
            onClick={() => setOpen(true)}
          >
            <ItemIcon icon={icons.language} />
            <span className={LABEL_CLASS}>{t("profile.changeLanguage")}</span>
          </button>
        </li>
        <li>
          <GuardedLink href="/profile/history" className={ITEM_CLASS}>
            <ItemIcon icon={icons.history} />
            <span className={LABEL_CLASS}>{t("profile.history")}</span>
          </GuardedLink>
        </li>
        <li>
          <GuardedLink href="/profile/received-gifts" className={ITEM_CLASS}>
            <ItemIcon icon={icons.received} />
            <span className={LABEL_CLASS}>{t("profile.receivedGifts")}</span>
          </GuardedLink>
        </li>
        <li>
          <GuardedLink href="/profile/edit" className={ITEM_CLASS}>
            <ItemIcon icon={icons.edit} />
            <span className={LABEL_CLASS}>{t("profile.editProfile")}</span>
          </GuardedLink>
        </li>
      </ul>
      <LanguageDialog open={open} onClose={() => setOpen(false)} />
    </section>
  );
}
