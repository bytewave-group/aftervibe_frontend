"use client";

import { AUTH_FIELD_BOX, AUTH_INPUT, AUTH_SUBMIT_CLASS, AUTH_SUBMIT_STYLE, AuthFieldIcon } from "@/components/auth/authStyles";
import { useAuth } from "@/components/auth/AuthProvider";
import { fetchOtpChannels, OTP_CHANNELS, sendOtp, verifyOtp, type OtpChannel } from "@/lib/api/otp";
import {
  COUNTRY_OPTIONS,
  DEFAULT_COUNTRY_ID,
  composePhone,
  isValidNationalNumber,
} from "@/lib/auth/phone";
import { useTranslations } from "@/i18n/locale-provider";
import { useEffect, useState, type FormEvent } from "react";

const ERROR_KEYS: Record<string, string> = {
  missing: "register.errorMissing",
  mismatch: "register.errorPasswordMatch",
  short_password: "register.errorPasswordLength",
  phone: "register.errorPhone",
  otp: "register.errorOtp",
  otp_required: "register.errorOtpRequired",
  otp_expired: "register.errorOtpExpired",
  otp_attempts: "register.errorOtpAttempts",
  otp_cooldown: "register.errorOtpCooldown",
  otp_limit: "register.errorOtpLimit",
  otp_send_failed: "register.errorOtpSendFailed",
  otp_unavailable: "register.errorOtpUnavailable",
  phone_taken: "register.errorPhoneTaken",
  username_taken: "register.errorUsernameTaken",
  generic: "register.errorGeneric",
  network: "register.errorNetwork",
};


const RESEND_SECONDS = 60;

const CHANNEL_LABEL_KEYS: Record<OtpChannel, string> = {
  sms: "register.channelSms",
  whatsapp: "register.channelWhatsapp",
};

const SEND_ERRORS: Record<string, string> = {
  phone_taken: "phone_taken",
  cooldown: "otp_cooldown",
  limit: "otp_limit",
  send_failed: "otp_send_failed",
  unavailable: "otp_unavailable",
  network: "network",
};

export function AuthRegisterForm({ redirectTo }: { redirectTo: string }) {
  const t = useTranslations();
  const { register } = useAuth();
  const [countryId, setCountryId] = useState(DEFAULT_COUNTRY_ID);
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [channel, setChannel] = useState<OtpChannel>("whatsapp");
  const [channels, setChannels] = useState<OtpChannel[]>(OTP_CHANNELS);
  const [otpSent, setOtpSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [pending, setPending] = useState(false);
  const [clientError, setClientError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  void redirectTo;

  useEffect(() => {
    let active = true;
    void fetchOtpChannels().then((list) => {
      if (!active) return;
      setChannels(list);
      setChannel((current) => (list.includes(current) ? current : (list[0] ?? current)));
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = window.setInterval(() => {
      setCountdown((value) => (value <= 1 ? 0 : value - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [countdown]);

  const errorKey = clientError
    ? ERROR_KEYS[clientError] ?? "register.errorGeneric"
    : serverError
      ? (ERROR_KEYS[serverError] ?? "register.errorGeneric")
      : null;

  const handleSendOtp = async () => {
    if (sending || countdown > 0 || pending) return;
    setClientError(null);
    if (channels.length === 0) {
      setClientError("otp_unavailable");
      return;
    }
    if (!isValidNationalNumber(phone)) {
      setClientError("phone");
      return;
    }
    setSending(true);
    const result = await sendOtp(phone, countryId, channel);
    setSending(false);
    if (!result.ok) {
      setClientError(SEND_ERRORS[result.error] ?? "generic");
      if (result.error === "cooldown" && result.retryAfter) setCountdown(result.retryAfter);
      return;
    }
    setOtpSent(true);
    setCountdown(result.resendIn ?? RESEND_SECONDS);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;
    const form = event.currentTarget;
    const username = String(new FormData(form).get("username") ?? "").trim();
    const password = String(new FormData(form).get("password") ?? "");
    const confirmation = String(new FormData(form).get("password_confirmation") ?? "");

    setClientError(null);
    setServerError(null);

    if (!username || !password || !confirmation || !phone.trim() || !otp.trim()) {
      setClientError("missing");
      return;
    }
    if (password.length < 6) {
      setClientError("short_password");
      return;
    }
    if (password !== confirmation) {
      setClientError("mismatch");
      return;
    }
    if (!isValidNationalNumber(phone)) {
      setClientError("phone");
      return;
    }
    if (!otpSent) {
      setClientError("otp_required");
      return;
    }

    const verified = await verifyOtp(phone, countryId, otp);
    if (!verified.ok) {
      setClientError("otp");
      return;
    }

    setPending(true);
    const result = await register({
      phone: composePhone(countryId, phone),
      username,
      password,
      passwordConfirmation: confirmation,
      otp,
    });
    setPending(false);
    if (result?.error) {
      setServerError(result.error);
    }
  };

  const composed = composePhone(countryId, phone);

  return (
    <form onSubmit={(event) => void handleSubmit(event)} className="mt-[15px] flex flex-col">
      <input type="hidden" name="redirect" value={redirectTo} />
      <input type="hidden" name="phone" value={composed} />

      <label className="sr-only" htmlFor="auth-register-username">
        {t("register.usernamePlaceholder")}
      </label>
      <div className={`${AUTH_FIELD_BOX}`}>
        <AuthFieldIcon name="user" />
        <input
          id="auth-register-username"
          name="username"
          type="text"
          autoComplete="username"
          required
          placeholder={t("register.usernamePlaceholder")}
          className={AUTH_INPUT}
        />
      </div>

      <label className="sr-only" htmlFor="auth-register-password">
        {t("register.passwordPlaceholder")}
      </label>
      <div className={`${AUTH_FIELD_BOX} mt-[16px]`}>
        <AuthFieldIcon name="lock" />
        <input
          id="auth-register-password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          placeholder={t("register.passwordPlaceholder")}
          className={AUTH_INPUT}
        />
      </div>

      <label className="sr-only" htmlFor="auth-register-confirm">
        {t("register.confirmPlaceholder")}
      </label>
      <div className={`${AUTH_FIELD_BOX} mt-[16px]`}>
        <AuthFieldIcon name="lock" />
        <input
          id="auth-register-confirm"
          name="password_confirmation"
          type="password"
          autoComplete="new-password"
          required
          placeholder={t("register.confirmPlaceholder")}
          className={AUTH_INPUT}
        />
      </div>

      <div className={`${AUTH_FIELD_BOX} mt-[16px]`}>
        <AuthFieldIcon name="phone" />
        <label className="sr-only" htmlFor="auth-register-country">
          {t("register.countryAria")}
        </label>
        <div className="relative ml-[45px] shrink-0">
          <select
            id="auth-register-country"
            value={countryId}
            onChange={(event) => setCountryId(event.target.value)}
            className="h-[48px] appearance-none bg-transparent pr-[22px] pl-[6px] text-[15px] leading-none font-normal text-white outline-none"
          >
            {COUNTRY_OPTIONS.map((option) => (
              <option key={option.id} value={option.id} className="bg-[#181316] text-white">
                {option.label}
              </option>
            ))}
          </select>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/voxx/auth-caret.svg"
            alt=""
            width={7}
            height={5}
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 right-[6px] -translate-y-1/2 rotate-180"
          />
        </div>
        
        <label className="sr-only" htmlFor="auth-register-phone">
          {t("register.phonePlaceholder")}
        </label>
        <input
          id="auth-register-phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          required
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
          placeholder={t("register.phonePlaceholder")}
          className="h-full min-w-0 flex-1 bg-transparent pr-4 pl-[16px] text-[15px] text-white outline-none placeholder:text-[#565656]"
        />
      </div>

      <div
        role="radiogroup"
        aria-label={t("register.channelLabel")}
        className={`${AUTH_FIELD_BOX} mt-[16px] gap-1 p-1`}
      >
        <span className="shrink-0 pr-1 pl-[16px] text-[15px] leading-none text-[#565656]">
          {t("register.channelLabel")}
        </span>
        {channels.map((option) => (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={channel === option}
            disabled={sending || pending}
            onClick={() => setChannel(option)}
            className={`anim-press h-full min-w-0 flex-1 rounded-[6px] text-[14px] leading-none font-bold disabled:opacity-60 ${
              channel === option ? "bg-[#da2220] text-white" : "text-[#a6a0a3]"
            }`}
          >
            {t(CHANNEL_LABEL_KEYS[option])}
          </button>
        ))}
      </div>

      <div className={`${AUTH_FIELD_BOX} mt-[16px]`}>
        <AuthFieldIcon name="sms" />
        <label className="sr-only" htmlFor="auth-register-otp">
          {t("register.otpPlaceholder")}
        </label>
        <input
          id="auth-register-otp"
          name="otp"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          required
          maxLength={6}
          value={otp}
          onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))}
          placeholder={t("register.otpPlaceholder")}
          className={AUTH_INPUT}
        />
        <button
          type="button"
          disabled={sending || countdown > 0 || pending}
          onClick={() => void handleSendOtp()}
          className="shrink-0 pr-[18px] text-[15px] leading-none font-normal text-white disabled:text-white/40"
        >
          {sending
            ? t("register.sendingOtp")
            : countdown > 0
              ? t("register.resendOtp", { n: countdown })
              : t("register.sendOtp")}
        </button>
      </div>

      {otpSent && !errorKey ? (
        <p className="mt-3 text-[13px] leading-snug text-[#fda565]" role="status">
          {t("register.otpSent")}
        </p>
      ) : null}

      {errorKey ? (
        <p className="mt-3 text-[13px] leading-snug font-bold text-[#f0454a]" role="alert">
          {t(errorKey)}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className={AUTH_SUBMIT_CLASS}
        style={AUTH_SUBMIT_STYLE}
      >
        {pending ? t("register.submitting") : t("register.submit")}
      </button>
    </form>
  );
}
