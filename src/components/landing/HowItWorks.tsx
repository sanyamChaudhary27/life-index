import Reveal from "../Reveal";
import { CalendarIcon, ChartLine, Users } from "../Icons";

const STEPS = [
  {
    n: "01",
    icon: CalendarIcon,
    title: "Tell us when you arrived",
    body: "Date, minute, and the time zone of your birthplace. We convert it to one exact UTC instant using the IANA rules that were in force that day — daylight saving included, even for a summer birth in New York or a 1980s offset that no longer exists.",
  },
  {
    n: "02",
    icon: Users,
    title: "We count everyone older",
    body: "The UN publishes how many people of every single year of age are alive on 1 July each year. We place you on that age grid, split your own year-of-age bucket evenly, and interpolate between the two surrounding anchors to this exact second.",
  },
  {
    n: "03",
    icon: ChartLine,
    title: "Watch your place move",
    body: "People born before you can only leave the population, and nobody new can be born older than you. Your rank is a slow, one-way climb. Life Index ticks it live, projects your next day, records a snapshot each day you visit, and lets you bookmark past days that mattered.",
  },
];

export default function HowItWorks() {
  return (
    <section id="how" className="relative scroll-mt-24 py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <Reveal className="max-w-3xl">
          <p className="eyebrow">The idea</p>
          <h2 className="mt-4 font-display text-[2.6rem] leading-[1.02] tracking-[-0.02em] text-cream sm:text-[3.6rem]">
            One number, computed with <em className="italic text-gradient-gold">unusual care.</em>
          </h2>
          <p className="mt-5 max-w-2xl text-[1.02rem] leading-relaxed text-fog">
            There is no public roll-call of every living person. So we don&apos;t pretend there is. Life Index is a
            transparent demographic model built from the most complete data humanity has — and it tells you exactly
            how sure it is.
          </p>
        </Reveal>

        <div className="relative mt-14 grid gap-5 md:grid-cols-3">
          <div className="pointer-events-none absolute left-[16%] right-[16%] top-[3.4rem] hidden h-px bg-gradient-to-r from-transparent via-white/15 to-transparent md:block" />
          {STEPS.map((step, i) => {
            const Icon = step.icon;
            return (
              <Reveal key={step.n} delay={i * 110}>
                <article className="card relative h-full p-7 transition-transform duration-300 hover:-translate-y-1">
                  <div className="flex items-center justify-between">
                    <span className="relative z-10 flex h-12 w-12 items-center justify-center rounded-2xl border border-gold/25 bg-gold/[0.08] text-gold-soft">
                      <Icon size={22} />
                    </span>
                    <span className="font-display text-[2.1rem] italic leading-none text-white/15">{step.n}</span>
                  </div>
                  <h3 className="mt-6 text-[1.12rem] font-bold tracking-tight text-cream">{step.title}</h3>
                  <p className="mt-3 text-[0.92rem] leading-relaxed text-fog">{step.body}</p>
                </article>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
