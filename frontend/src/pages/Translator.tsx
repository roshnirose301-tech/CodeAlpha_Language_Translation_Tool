
import { useCallback, useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { motion, AnimatePresence } from "motion/react";
import { toast } from "sonner";
import {
  ArrowLeftRight,
  Check,
  Copy,
  History,
  Languages,
  Loader2,
  Moon,
  RotateCcw,
  Sparkles,
  Square,
  Sun,
  Trash2,
  TriangleAlert,
  Volume2,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Toaster } from "@/components/ui/sonner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ApiError, apiPost } from "@/lib/api";
import { cn } from "@/lib/utils";
import {
  LANGUAGES,
  LANG_BY_CODE,
  QUICK_CODES,
  langLabel,
  type TranslateRequest,
  type TranslateResponse,
} from "@/lib/languages";

const MAX_CHARS = 5000;
const HISTORY_KEY = "codealpha-translate-history";

interface HistoryItem {
  id: string;
  text: string;
  translated: string;
  source: string;
  target: string;
  detected: string | null;
}

function loadHistory(): HistoryItem[] {
  try {
    return JSON.parse(
      localStorage.getItem(HISTORY_KEY) ?? "[]",
    ) as HistoryItem[];
  } catch {
    return [];
  }
}

function errorMessage(err: unknown): string {
  if (err instanceof ApiError) {
    const body = err.body as { detail?: unknown } | null;

    if (typeof body?.detail === "string") {
      return body.detail;
    }

    if (err.status === 422) {
      return "Please check your input (max 5000 characters).";
    }

    return `Translation failed (error ${err.status}). Please try again.`;
  }

  return "Network error — could not reach the translation service. Check your connection and retry.";
}

/* ---------- Language picker: dropdown + quick pills ---------- */

function LanguagePicker({
  side,
  value,
  onChange,
  allowAuto,
}: {
  side: "source" | "target";
  value: string;
  onChange: (v: string) => void;
  allowAuto: boolean;
}) {
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-2">
      <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
        {side === "source" ? "From" : "To"}
      </span>

      <Select
        value={value}
        onValueChange={(v: string) => v && onChange(v)}
      >
        <SelectTrigger
          data-testid={`${side}-language-select`}
          aria-label={
            side === "source" ? "Source language" : "Target language"
          }
          className="h-11 w-full bg-card text-[15px] font-medium"
        >
          <SelectValue>
            {(v) => langLabel(v as string)}
          </SelectValue>
        </SelectTrigger>

        <SelectContent className="max-h-80">
          {allowAuto && (
            <SelectItem
              value="auto"
              data-testid={`${side}-option-auto`}
            >
              Auto Detect
            </SelectItem>
          )}

          {LANGUAGES.map((l) => (
            <SelectItem
              key={l.code}
              value={l.code}
              data-testid={`${side}-option-${l.code}`}
            >
              <span>{l.name}</span>
              <span className="ml-2 text-muted-foreground">
                {l.native}
              </span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
        {(allowAuto ? ["auto", ...QUICK_CODES] : QUICK_CODES).map(
          (code) => {
            const active = value === code;

            return (
              <button
                key={code}
                type="button"
                data-testid={`${side}-pill-${code}`}
                onClick={() => onChange(code)}
                className={cn(
                  "shrink-0 rounded-full border px-3 py-1.5 text-[13px] font-medium transition-[background-color,color,border-color,transform] duration-150 active:scale-95",
                  active
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground",
                )}
              >
                {code === "auto"
                  ? "Detect"
                  : LANG_BY_CODE[code].native}
              </button>
            );
          },
        )}
      </div>
    </div>
  );
}

/* ---------- Page ---------- */

export default function Translator() {
  const [text, setText] = useState("");
  const [source, setSource] = useState("auto");
  const [target, setTarget] = useState("ta");
  const [result, setResult] =
    useState<TranslateResponse | null>(null);
  const [copied, setCopied] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [swapTurns, setSwapTurns] = useState(0);
  const [history, setHistory] =
    useState<HistoryItem[]>(loadHistory);
  const [dark, setDark] = useState(() =>
    document.documentElement.classList.contains("dark"),
  );

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem("theme", dark ? "dark" : "light");
  }, [dark]);

  useEffect(() => {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
  }, [history]);

  useEffect(
    () => () => window.speechSynthesis?.cancel(),
    [],
  );

  const mutation = useMutation({
    mutationFn: (body: TranslateRequest) =>
      apiPost<TranslateResponse>("/translate", body),

    onSuccess: (data, vars) => {
      setResult(data);

      setHistory((h) =>
        [
          {
            id: crypto.randomUUID(),
            text: vars.text,
            translated: data.translated_text,
            source: vars.source_lang,
            target: vars.target_lang,
            detected: data.detected_language,
          },
          ...h.filter(
            (x) =>
              !(
                x.text === vars.text &&
                x.target === vars.target_lang
              ),
          ),
        ].slice(0, 8),
      );
    },
  });

  const canTranslate =
    text.trim().length > 0 && !mutation.isPending;

  const runTranslate = useCallback(() => {
    if (!text.trim()) {
      toast.error("Please enter some text to translate.");
      return;
    }

    if (source !== "auto" && source === target) {
      toast.error("Source and target languages are the same.");
      return;
    }

    window.speechSynthesis?.cancel();
    setSpeaking(false);

    mutation.mutate({
      text: text.trim(),
      source_lang: source,
      target_lang: target,
    });
  }, [text, source, target, mutation]);

  const handleSwap = () => {
    const newTarget =
      source === "auto"
        ? result?.detected_language &&
          LANG_BY_CODE[result.detected_language]
          ? result.detected_language
          : "en"
        : source;

    setSource(target);
    setTarget(newTarget === target ? "en" : newTarget);

    if (result?.translated_text) {
      setText(result.translated_text);
      setResult(null);
    }

    mutation.reset();
    setSwapTurns((t) => t + 1);
  };

  const handleCopy = async () => {
    if (!result) return;

    try {
      await navigator.clipboard.writeText(result.translated_text);
      setCopied(true);
      toast.success("Translation copied to clipboard!");

      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error(
        "Could not copy — your browser blocked clipboard access.",
      );
    }
  };

  const handleSpeak = () => {
    if (!result) return;

    const synth = window.speechSynthesis;

    if (!synth) {
      toast.error(
        "Text-to-speech isn't supported in this browser.",
      );
      return;
    }

    if (speaking) {
      synth.cancel();
      setSpeaking(false);
      return;
    }

    const utter = new SpeechSynthesisUtterance(
      result.translated_text,
    );

    const lang =
      LANG_BY_CODE[result.target_lang]?.bcp47 ??
      result.target_lang;

    utter.lang = lang;

    const voice = synth
      .getVoices()
      .find((v) =>
        v.lang
          .toLowerCase()
          .startsWith(result.target_lang),
      );

    if (voice) {
      utter.voice = voice;
    }

    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);

    synth.cancel();
    synth.speak(utter);
    setSpeaking(true);
  };

  const clearAll = () => {
    setText("");
    setResult(null);
    mutation.reset();
    window.speechSynthesis?.cancel();
    setSpeaking(false);
  };

  const restore = (item: HistoryItem) => {
    setText(item.text);
    setSource(item.source);
    setTarget(item.target);

    setResult({
      translated_text: item.translated,
      source_lang: item.source,
      target_lang: item.target,
      detected_language: item.detected,
      provider: "history",
    });

    mutation.reset();

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  const words = result
    ? result.translated_text
        .trim()
        .split(/\s+/)
        .filter(Boolean).length
    : 0;

  const isRtl = ["ar", "he", "ur", "fa"].includes(target);

  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-grid [mask-image:linear-gradient(to_bottom,black,transparent)]" />

      {/* Header */}

      <header className="sticky top-0 z-30 border-b border-border/70 bg-background/75 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground shadow-[0_6px_20px_-6px] shadow-primary/60">
              <Languages className="size-5" />
            </div>

            <div className="min-w-0">
              <p
                className="truncate font-heading text-[15px] font-bold leading-tight sm:text-base"
                data-testid="app-brand"
              >
                CodeAlpha
              </p>

              <p className="truncate text-xs text-muted-foreground">
                Language Translation Tool
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Badge
              variant="outline"
              className="hidden h-7 gap-1 px-2.5 sm:inline-flex"
              data-testid="language-count-badge"
            >
              <Sparkles className="size-3.5 text-primary" />
              {LANGUAGES.length} languages
            </Badge>

            <Button
              variant="outline"
              size="icon"
              aria-label="Toggle theme"
              data-testid="theme-toggle-btn"
              onClick={() => setDark((d) => !d)}
              className="size-10"
            >
              {dark ? (
                <Sun className="size-4" />
              ) : (
                <Moon className="size-4" />
              )}
            </Button>
          </div>
        </div>
      </header>

      <main className="relative mx-auto max-w-7xl px-4 pb-16 pt-8 sm:px-6 sm:pt-12 lg:px-8">
        {/* Hero */}

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: 0.45,
            ease: "easeOut",
          }}
          className="mb-8 max-w-2xl"
        >
          <p className="mb-3 font-mono text-xs uppercase tracking-[0.18em] text-primary">
            Real-time · AI-powered
          </p>

          <h1
            className="font-heading text-3xl font-extrabold leading-[1.1] tracking-tight sm:text-4xl lg:text-5xl"
            data-testid="page-title"
          >
            Translate anything,
            <br className="hidden sm:block" />{" "}
            <span className="text-primary">
              across 30+ languages.
            </span>
          </h1>

          <p className="mt-3 text-base text-muted-foreground sm:text-lg">
            From English to தமிழ், हिन्दी, 日本語 and beyond —
            accurate translations in seconds.
          </p>
        </motion.div>

        {/* Language bar */}

        <section className="mb-4 rounded-2xl border border-border bg-card/80 p-3 shadow-sm backdrop-blur sm:p-4">
          <div className="flex flex-col items-stretch gap-3 md:flex-row md:items-start">
            <LanguagePicker
              side="source"
              value={source}
              onChange={setSource}
              allowAuto
            />

            <div className="flex justify-center md:pt-7">
              <motion.button
                type="button"
                aria-label="Swap languages"
                title="Swap languages"
                data-testid="swap-languages-btn"
                onClick={handleSwap}
                animate={{
                  rotate: swapTurns * 180,
                }}
                transition={{
                  type: "spring",
                  stiffness: 260,
                  damping: 18,
                }}
                whileTap={{ scale: 0.9 }}
                className="grid size-11 place-items-center rounded-full border border-border bg-background text-primary shadow-sm transition-colors hover:border-primary hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <ArrowLeftRight className="size-[18px] rotate-90 md:rotate-0" />
              </motion.button>
            </div>

            <LanguagePicker
              side="target"
              value={target}
              onChange={setTarget}
              allowAuto={false}
            />
          </div>
        </section>

        {/* Panes */}

        <section className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-2 lg:gap-5">
          {/* Source */}

          <div className="flex min-h-[280px] flex-col rounded-2xl border border-border bg-card p-4 shadow-sm transition-[border-color,box-shadow] duration-200 focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/10 sm:min-h-[340px] sm:p-5">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span
                className="text-sm font-semibold"
                data-testid="source-pane-label"
              >
                {langLabel(source)}
              </span>

              <AnimatePresence>
                {source === "auto" &&
                  result?.detected_language && (
                    <motion.span
                      initial={{
                        opacity: 0,
                        scale: 0.9,
                      }}
                      animate={{
                        opacity: 1,
                        scale: 1,
                      }}
                      exit={{ opacity: 0 }}
                    >
                      <Badge
                        className="bg-accent text-accent-foreground"
                        data-testid="detected-lang-badge"
                      >
                        Detected:{" "}
                        {langLabel(result.detected_language)}
                      </Badge>
                    </motion.span>
                  )}
              </AnimatePresence>
            </div>

            <Textarea
              data-testid="source-text-input"
              value={text}
              maxLength={MAX_CHARS}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (
                  (e.ctrlKey || e.metaKey) &&
                  e.key === "Enter"
                ) {
                  e.preventDefault();
                  runTranslate();
                }
              }}
              placeholder="Enter text to translate or paste here..."
              aria-label="Text to translate"
              className="min-h-[180px] flex-1 resize-none border-0 bg-transparent p-0 text-lg leading-relaxed shadow-none focus-visible:ring-0 dark:bg-transparent sm:text-xl"
            />

            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
              <div className="flex items-center gap-2">
                <span
                  className="font-mono text-xs text-muted-foreground"
                  data-testid="char-count"
                >
                  {text.length}/{MAX_CHARS}
                </span>

                {text && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={clearAll}
                    data-testid="clear-source-btn"
                    aria-label="Clear text"
                  >
                    <X className="size-4" />
                    Clear
                  </Button>
                )}
              </div>

              <div className="flex items-center gap-3">
                <span className="hidden font-mono text-[11px] text-muted-foreground sm:inline">
                  Ctrl + Enter
                </span>

                <Button
                  data-testid="translate-submit-btn"
                  onClick={runTranslate}
                  disabled={!canTranslate}
                  className="h-11 min-w-[140px] gap-2 px-5 text-[15px] font-semibold shadow-[0_8px_24px_-10px] shadow-primary/70 transition-[transform,box-shadow,background-color] active:scale-[0.97]"
                >
                  {mutation.isPending ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      Translating…
                    </>
                  ) : (
                    <>
                      <Languages className="size-4" />
                      Translate
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>

          {/* Target */}

          <div className="relative flex min-h-[280px] flex-col overflow-hidden rounded-2xl border border-border bg-secondary/60 p-4 shadow-sm sm:min-h-[340px] sm:p-5">
            {mutation.isPending && (
              <div className="absolute inset-x-0 top-0 h-1 overflow-hidden bg-primary/15">
                <div className="animate-shimmer-bar h-full w-1/3 bg-primary" />
              </div>
            )}

            <div className="mb-2 flex items-center justify-between">
              <span
                className="text-sm font-semibold"
                data-testid="target-pane-label"
              >
                {langLabel(target)}
              </span>

              {result && result.provider !== "history" && (
                <span className="font-mono text-[11px] text-muted-foreground">
                  via AI translation
                </span>
              )}
            </div>

            <div className="flex-1">
              {mutation.isError && (
                <motion.div
                  initial={{
                    opacity: 0,
                    y: -6,
                  }}
                  animate={{
                    opacity: 1,
                    y: 0,
                  }}
                  role="alert"
                  data-testid="translation-error-banner"
                  className="mb-3 flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
                >
                  <TriangleAlert className="mt-0.5 size-4 shrink-0" />

                  <p
                    className="flex-1"
                    data-testid="translation-error-message"
                  >
                    {errorMessage(mutation.error)}
                  </p>

                  <Button
                    variant="outline"
                    size="sm"
  
