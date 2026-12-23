import { useState } from "react";
import { motion } from "framer-motion";
import { Helmet } from "react-helmet-async";
import { z } from "zod";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarBlank,
  CheckCircle,
  DiscordLogo,
  Gift,
  InstagramLogo,
  Lock,
} from "@phosphor-icons/react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Reveal from "@/components/Reveal";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";

const ease = [0.16, 1, 0.3, 1] as const;

const MASTERCLASS = {
  title: "IFVG Masterclass",
  url: "https://ifvg.in/masterclass",
  /** 2 Jan 2027, 4:00 PM IST. */
  date: "Saturday, 2 January 2027",
  time: "4:00 PM IST",
  price: 999,
  instagramUrl: "https://www.instagram.com/arjun_ifvg",
  discordUrl: "https://discord.gg/SCHeKKCa6c",
};

type StepKey = "instagram" | "discord";
const STEPS: { key: StepKey; title: string; body: string; cta: string; url: string; Icon: typeof InstagramLogo }[] = [
  {
    key: "instagram",
    title: "Follow me on Instagram",
    body: "Follow @arjun_ifvg for updates and reminders before the masterclass.",
    cta: "Open Instagram",
    url: MASTERCLASS.instagramUrl,
    Icon: InstagramLogo,
  },
  {
    key: "discord",
    title: "Join the Discord server",
    body: "Join the community server. The masterclass details and reminders are shared there too.",
    cta: "Open Discord",
    url: MASTERCLASS.discordUrl,
    Icon: DiscordLogo,
  },
];

const STORAGE_KEY = "ifvg-masterclass-steps";
const loadSteps = (): Record<StepKey, boolean> => {
  try {
    const v = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}");
    return { instagram: v.instagram === true, discord: v.discord === true };
  } catch {
    return { instagram: false, discord: false };
  }
};

/**
 * Instagram and Discord don't tell us who followed or joined, so a step is "verified" in two stages:
 * the visitor has to open the link, and then confirm they finished. Only then does the form unlock.
 */
const StepsGate = ({
  done,
  onDone,
}: {
  done: Record<StepKey, boolean>;
  onDone: (k: StepKey) => void;
}) => {
  const [opened, setOpened] = useState<Record<StepKey, boolean>>({ instagram: false, discord: false });
  return (
    <div className="border border-foreground bg-card p-6 sm:p-10">
      <p className="type-label rule-mark text-muted-foreground">Step 1 · Complete both to unlock</p>
      <ol className="mt-6 space-y-4">
        {STEPS.map(({ key, title, body, cta, url, Icon }) => (
          <li key={key} className={`border p-5 ${done[key] ? "border-primary" : "border-border"}`}>
            <div className="flex items-start gap-4">
              {done[key] ? (
                <CheckCircle className="mt-0.5 h-7 w-7 shrink-0 text-primary" weight="fill" aria-label="Done" />
              ) : (
                <Icon className="mt-0.5 h-7 w-7 shrink-0" weight="fill" aria-hidden="true" />
              )}
              <div className="min-w-0">
                <h3 className="type-heading text-[1.25rem]">{title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{body}</p>
                {!done[key] && (
                  <div className="mt-4 flex flex-wrap gap-3">
                    <Button asChild size="sm" variant="outline">
                      <a
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => setOpened((o) => ({ ...o, [key]: true }))}
                      >
                        {cta}
                        <ArrowUpRight weight="bold" />
                      </a>
                    </Button>
                    <Button size="sm" disabled={!opened[key]} onClick={() => onDone(key)}>
                      I've done this
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </li>
        ))}
      </ol>
      <p className="mt-5 flex items-start gap-2 text-sm text-muted-foreground">
        <Lock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        The registration form unlocks once both steps are done.
      </p>
    </div>
  );
};

const emailSchema = z.string().trim().min(1, "Add your email").email("That email doesn't look right").max(255);

const learn = [
  { title: "The IFVG, from first principles", body: "What an inverse fair value gap is, why price respects it, and how to spot a real one." },
  { title: "Reading the market's intent", body: "Liquidity, displacement and structure: the context that decides whether a setup is worth taking." },
  { title: "Entries, stops and targets", body: "A clear way to define where you're wrong and where you're paid, before you click anything." },
  { title: "Risk and the right mindset", body: "How to protect your capital and stay consistent when the market doesn't cooperate." },
];

const HeroLine = ({ children, delay }: { children: React.ReactNode; delay: number }) => (
  <span className="clip-line block">
    <motion.span className="block" initial={{ y: "108%" }} animate={{ y: 0 }} transition={{ duration: 1, delay, ease }}>
      {children}
    </motion.span>
  </span>
);

const RegisterForm = () => {
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState(""); // honeypot
  const [error, setError] = useState<string>();
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  if (done) {
    return (
      <div className="border border-foreground bg-card p-8 sm:p-10" role="status">
        <CheckCircle className="h-12 w-12 text-primary" weight="fill" aria-hidden="true" />
        <h3 className="type-title mt-6 text-[clamp(2.25rem,5vw,3.25rem)]">You're in. See you on 2 Jan.</h3>
        <p className="mt-4 max-w-md text-[1.0625rem] text-muted-foreground">
          I'll email the joining details to you before the masterclass starts at {MASTERCLASS.time}. Check your inbox
          (and spam) closer to the day.
        </p>
      </div>
    );
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    const parsed = emailSchema.safeParse(email);
    if (!parsed.success) {
      setError(parsed.error.issues[0].message);
      document.getElementById("mc-email")?.focus();
      return;
    }
    if (website) {
      setDone(true);
      return;
    }
    setSubmitting(true);
    const { error: err } = await supabase.from("masterclass_registrations").insert({ email: parsed.data });
    setSubmitting(false);
    // Already registered counts as success: they're on the list.
    if (err && err.code !== "23505") {
      toast({
        title: "Couldn't register you",
        description: "Please try again in a moment.",
        variant: "destructive",
      });
      return;
    }
    setDone(true);
  };

  return (
    <form onSubmit={submit} noValidate className="border border-foreground bg-card p-6 sm:p-10">
      <p className="type-label rule-mark text-muted-foreground">Register</p>
      <h3 className="type-title mt-5 text-[clamp(2rem,4vw,2.75rem)]">Reserve your free seat</h3>

      <div className="mt-8">
        <label htmlFor="mc-email" className="field-label">
          Your email
        </label>
        <input
          id="mc-email"
          type="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setError(undefined);
          }}
          placeholder="you@example.com"
          maxLength={255}
          autoComplete="email"
          aria-invalid={!!error}
          aria-describedby={error ? "mc-email-error" : undefined}
          className="field"
        />
        {error && (
          <p id="mc-email-error" role="alert" className="mt-2 text-sm font-medium text-destructive">
            {error}
          </p>
        )}
      </div>

      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Website
          <input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
        </label>
      </div>

      <Button type="submit" size="lg" disabled={submitting} className="mt-8 w-full sm:w-auto">
        {submitting ? "Registering…" : "Register for free"}
        {!submitting && <ArrowRight weight="bold" />}
      </Button>

      <p className="mt-5 flex items-start gap-2 text-sm text-muted-foreground">
        <Lock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        We'll only use your email to send the masterclass details.
      </p>
    </form>
  );
};

const RegisterBlock = () => {
  const [done, setDone] = useState<Record<StepKey, boolean>>(loadSteps);
  const unlocked = done.instagram && done.discord;
  const mark = (k: StepKey) =>
    setDone((d) => {
      const next = { ...d, [k]: true };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        /* private mode: the unlock just won't survive a refresh */
      }
      return next;
    });
  if (unlocked) return <RegisterForm />;
  return (
    <div className="space-y-6">
      <StepsGate done={done} onDone={mark} />
      <div className="relative border border-foreground bg-card p-6 opacity-50 sm:p-10" aria-disabled="true">
        <p className="type-label rule-mark flex items-center gap-2 text-muted-foreground">
          <Lock weight="fill" className="h-4 w-4" aria-hidden="true" />
          Step 2 · Locked
        </p>
        <h3 className="type-title mt-5 text-[clamp(2rem,4vw,2.75rem)]">Reserve your free seat</h3>
        <p className="mt-4 text-muted-foreground">Finish the two steps above to unlock your registration.</p>
      </div>
    </div>
  );
};

const Masterclass = () => (
  <div className="min-h-[100dvh]">
    <Helmet>
      <title>IFVG Masterclass: Free on 2 Jan 2027 | Arjun IFVG</title>
      <meta
        name="description"
        content="Start your new year with life-changing knowledge. The IFVG Masterclass on 2 January 2027 at 4 PM IST is free, our holiday gift to you. Register with your email."
      />
      <link rel="canonical" href={MASTERCLASS.url} />
      <meta property="og:title" content="IFVG Masterclass: a holiday gift, 100% off" />
      <meta
        property="og:description"
        content="Start your new year with life-changing knowledge. 2 January 2027, 4 PM IST. Normally ₹999, free for the holidays."
      />
      <meta property="og:url" content={MASTERCLASS.url} />
      <meta property="og:type" content="website" />
      <meta property="og:image" content="https://ifvg.in/Ombed.png" />
      <meta name="twitter:card" content="summary_large_image" />
    </Helmet>

    <Header />
    <main id="main">
      {/* Hero */}
      <section className="shell pb-8 pt-8 sm:pt-12 lg:pb-12">
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8 }}
          className="type-label rule-mark text-muted-foreground"
        >
          A holiday gift from Arjun IFVG
        </motion.p>

        <h1 className="type-display mt-5 text-[clamp(3.5rem,19vw,5.5rem)] sm:mt-6 sm:text-[clamp(4rem,min(13.5vw,19vh),10.5rem)]">
          <HeroLine delay={0.1}>IFVG</HeroLine>
          <HeroLine delay={0.22}>Masterclass</HeroLine>
          <HeroLine delay={0.34}>
            <span className="mt-3 block text-[clamp(1.5rem,6.4vw,2.25rem)] leading-[1] tracking-[-0.025em] text-primary sm:mt-5 sm:text-[clamp(2rem,4.6vw,4rem)]">
              Start your new year with life-changing knowledge
            </span>
          </HeroLine>
        </h1>

        <div className="mt-8 grid gap-10 lg:mt-12 lg:grid-cols-12 lg:gap-12">
          <div className="flex min-w-0 flex-col justify-between gap-10 lg:col-span-6">
            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.5, ease }}
              className="type-lead max-w-lg"
            >
              One live session to understand how the IFVG really works, so the new year starts with a plan instead of
              guesswork. This year, the best trade is the one you make in yourself.
            </motion.p>
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.65, ease }}
            >
              <Button asChild size="lg">
                <a href="#register">
                  Claim my free seat
                  <ArrowRight weight="bold" />
                </a>
              </Button>
              <p className="type-label mt-5 text-muted-foreground">
                LIVE · 2 JAN 2027 · 4 PM IST · FOR EDUCATIONAL PURPOSES ONLY
              </p>
            </motion.div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.5, ease }}
            className="bg-panel text-panel-foreground lg:col-span-6"
          >
            <p className="type-label flex items-center gap-2 border-b border-panel-border px-6 py-4 text-panel-muted sm:px-8">
              <Gift weight="fill" className="h-4 w-4 text-signal" aria-hidden="true" />
              HOLIDAY GIFT · 100% OFF
            </p>
            <div className="p-6 sm:p-8">
              <p className="type-label text-panel-muted">PRICE</p>
              <p className="mt-3 flex flex-wrap items-baseline gap-x-5 gap-y-1">
                <span
                  className="type-display text-[clamp(2.5rem,5vw,4rem)] tabular-nums text-panel-muted line-through"
                  aria-label={`Regular price ₹${MASTERCLASS.price}`}
                >
                  ₹{MASTERCLASS.price}
                </span>
                <span className="type-display text-[clamp(4rem,8vw,6.5rem)] text-signal">FREE</span>
              </p>
              <p className="mt-4 text-panel-muted">100% off, our holiday gift to you.</p>
            </div>
            <div className="flex items-start gap-4 border-t border-panel-border p-6 sm:p-8">
              <CalendarBlank weight="fill" className="mt-1 h-6 w-6 shrink-0 text-signal" aria-hidden="true" />
              <div>
                <p className="type-heading text-[clamp(1.25rem,2.2vw,1.625rem)]">{MASTERCLASS.date}</p>
                <p className="mt-1 text-panel-muted">{MASTERCLASS.time}</p>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* What you'll learn */}
      <section className="shell py-16 sm:py-24">
        <Reveal>
          <p className="type-label rule-mark text-muted-foreground">What you'll learn</p>
          <h2 className="type-title mt-6 max-w-3xl text-[clamp(2.5rem,6vw,5rem)]">
            Knowledge that outlasts <span className="text-primary">the holidays.</span>
          </h2>
        </Reveal>
        <ol className="mt-12 grid gap-4 sm:grid-cols-2 lg:gap-6">
          {learn.map((l, i) => (
            <li key={l.title} className="flex">
              <Reveal delay={i * 0.06} className="flex w-full flex-col border border-foreground p-7 sm:p-8">
                <span className="type-mono text-sm text-primary">0{i + 1}</span>
                <h3 className="type-title mt-6 text-[clamp(1.75rem,2.6vw,2.25rem)]">{l.title}</h3>
                <p className="mt-4 text-muted-foreground">{l.body}</p>
              </Reveal>
            </li>
          ))}
        </ol>
      </section>

      {/* Register */}
      <section id="register" className="shell scroll-mt-20 py-6 sm:py-10">
        <div className="grid gap-10 border-t border-foreground pt-12 lg:grid-cols-12 lg:gap-16 lg:pt-16">
          <Reveal className="lg:col-span-5">
            <div className="lg:sticky lg:top-28">
              <p className="type-label rule-mark text-muted-foreground">Register</p>
              <h2 className="type-title mt-6 text-[clamp(2.5rem,5.5vw,4.5rem)]">Make 2027 the year it clicks</h2>
              <p className="type-lead mt-6 max-w-md text-muted-foreground">
                Follow on Instagram, join the Discord, then drop your email and your seat is saved. It's free, a gift for the holidays, and there's nothing to pay.
              </p>
            </div>
          </Reveal>
          <Reveal delay={0.08} className="lg:col-span-7">
            <RegisterBlock />
          </Reveal>
        </div>
      </section>

      <section className="shell pb-16 pt-10 sm:pb-24 sm:pt-16">
        <div className="grid gap-4 border-t border-border pt-8 lg:grid-cols-12 lg:gap-16">
          <p className="type-label text-muted-foreground lg:col-span-5">DISCLAIMER</p>
          <p className="max-w-2xl text-sm text-muted-foreground lg:col-span-7">
            This masterclass is for educational purposes only and is not financial advice. Trading carries risk, and you
            can lose money.
          </p>
        </div>
      </section>
    </main>
    <Footer />
  </div>
);

export default Masterclass;
