import Reveal from "../Reveal";
import { ChevronDown } from "../Icons";

const FAQS: { q: string; a: React.ReactNode }[] = [
  {
    q: "Am I really number 4,871,234,567?",
    a: (
      <>
        It is an estimate — a carefully built one. The UN knows how many people are alive at each single year of age,
        not who each person is. Within your year of age we assume birthdays are spread evenly, so someone born a day
        before you is normally placed just ahead of you. Your <em>timing margin</em> (about ±120 places for a minute
        recorded in 2026, ±172,000 for a date-only entry) shows how much your record&apos;s precision matters. Treat
        the number as a precise, honest estimate — not an identity.
      </>
    ),
  },
  {
    q: "Why is #1 the oldest person alive, not the newest arrival?",
    a: (
      <>
        Some sites, like the pioneering population.io, number the youngest living person #1. We flip the lens:{" "}
        <strong className="font-semibold text-cream">#1 is the person who has been alive longest</strong> — the closest
        to the beginning. It makes your number a story of progress: it only gets smaller. Your dashboard also shows
        your youth rank (#1 = youngest) if you prefer the original framing.
      </>
    ),
  },
  {
    q: "Can my age really be calculated to the nanosecond?",
    a: (
      <>
        The clock, yes: once we know your birth instant, counting elapsed time to nanoseconds is arithmetic, and the
        clock is synced to our server. The <em>birth record</em> cannot be that precise. No civil registry records
        birth to the second — the most any record holds is the minute (±30 seconds). We show nine decimal places
        because it is delightful and true that time passes that finely; the precision badge beside it keeps the claim
        honest.
      </>
    ),
  },
  {
    q: "I don't know my time of birth. What happens?",
    a: (
      <>
        Enter your birth date and mark the time as unknown. We place you at 00:00 in your birthplace&apos;s time zone
        — the start of your birth day — and widen the timing margin to roughly ±172,000 places, because you could
        have been born anywhere inside those 24 hours. Your rank, age and journey are all still computed in full, and
        the wider margin is shown right beside them. If you learn your minute later, add it in Account and we
        recompute everything with a margin of about ±120 places instead.
      </>
    ),
  },
  {
    q: "How can the counters be live if the data is annual?",
    a: (
      <>
        Each UN annual flow is spread uniformly across its calendar year, so the 2026 counters tick at 4.20 births
        and 2.02 deaths per second and reset from the model at every refresh. Your rank is recomputed on the server
        about once a minute and drifts locally in between. This is a projection anchored to the best annual estimates:
        accurate to the season, not to the second. We know of no public source that observes every birth and death on
        Earth in real time — and we&apos;d rather tell you that than fake it.
      </>
    ),
  },
  {
    q: "Why does my rank only improve — or does it?",
    a: (
      <>
        For the <strong className="font-semibold text-cream">world</strong>, yes: people born before you can only
        leave the population, and no one new can be born older than you. So the number of people older than you
        shrinks steadily. For a single country, migration complicates the picture — older people move in and out —
        so a country rank can occasionally move the other way. Your global rank is the purest measure.
      </>
    ),
  },
  {
    q: "What do you store about me? Can I leave?",
    a: (
      <>
        Your email, a bcrypt hash of your password, display name, birth details (date, minute if you gave one, time
        zone, birth country, sex for comparison), one rank snapshot per day you visit, and any moments you bookmark
        for past dates. No tracking pixels, no third-party analytics, no selling data. You can download everything as
        JSON and permanently delete your account and all of it from the account page.
      </>
    ),
  },
];

export default function FaqSection() {
  return (
    <section id="faq" className="relative scroll-mt-24 py-20 sm:py-28">
      <div className="mx-auto max-w-4xl px-5 sm:px-8">
        <Reveal className="text-center">
          <p className="eyebrow">Questions, answered</p>
          <h2 className="mt-4 font-display text-[2.6rem] leading-[1.02] tracking-[-0.02em] text-cream sm:text-[3.5rem]">
            The things people <em className="italic text-gradient-gold">ask first.</em>
          </h2>
        </Reveal>

        <div className="mt-12 space-y-3">
          {FAQS.map((item, i) => (
            <Reveal key={item.q} delay={i * 50}>
              <details className="group card overflow-hidden px-5 py-1 sm:px-7">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-[0.98rem] font-bold text-cream [&::-webkit-details-marker]:hidden">
                  <span>{item.q}</span>
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-fog transition-transform duration-300 group-open:rotate-180 group-open:text-gold">
                    <ChevronDown size={16} />
                  </span>
                </summary>
                <div className="pb-5 pr-8 text-[0.92rem] leading-relaxed text-fog">{item.a}</div>
              </details>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
