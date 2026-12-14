"use client";

import { useCallback } from "react";
import { useI18n } from "@/state/i18n-provider";
import { useLayers } from "@/state/layers-provider";

interface Recognition {
  lang: string;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  start: () => void;
}
type RecognitionCtor = new () => Recognition;

/** Fills a search box from the browser's speech recognition (Bangla or English by the app language). */
export function useVoiceSearch(onText: (text: string) => void) {
  const { lang, t } = useI18n();
  const { toast } = useLayers();
  return useCallback(() => {
    const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
    const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Ctor) return toast(lang === "bn" ? "এই ব্রাউজারে ভয়েস চলে না" : "Voice isn't supported in this browser");
    const r = new Ctor();
    r.lang = lang === "bn" ? "bn-BD" : "en-US";
    r.onresult = (e) => onText(e.results[0][0].transcript);
    r.onerror = () => toast(lang === "bn" ? "শোনা যায়নি" : "Didn't catch that");
    toast(t("listening"));
    r.start();
  }, [lang, t, toast, onText]);
}
