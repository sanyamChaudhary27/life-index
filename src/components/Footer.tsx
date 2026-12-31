import Link from "next/link";
import Logo from "./Logo";

export default function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="relative border-t border-white/[0.07]">
      <div className="mx-auto max-w-7xl px-5 py-14 sm:px-8">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <Logo />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-fog">
              Your place in the story of us. A live, honest estimate powered by the United Nations
              World Population Prospects 2024.
            </p>
            <p className="mt-4 text-xs leading-relaxed text-fog-dim">
              Data: UN DESA, Population Division (2024), World Population Prospects 2024, Online
              Edition — CC BY 3.0 IGO. Estimates are not civil-registry records.
            </p>
          </div>

          <div>
            <p className="eyebrow">Product</p>
            <ul className="mt-4 space-y-2.5 text-sm text-fog">
              <li><Link className="link-quiet !no-underline hover:!underline" href="/#find">Find your place</Link></li>
              <li><Link className="link-quiet !no-underline hover:!underline" href="/register">Create an account</Link></li>
              <li><Link className="link-quiet !no-underline hover:!underline" href="/app/explore">What-if studio</Link></li>
              <li><Link className="link-quiet !no-underline hover:!underline" href="/app/account">Account &amp; data</Link></li>
            </ul>
          </div>

          <div>
            <p className="eyebrow">Learn</p>
            <ul className="mt-4 space-y-2.5 text-sm text-fog">
              <li><Link className="link-quiet !no-underline hover:!underline" href="/methodology">Methodology</Link></li>
              <li><Link className="link-quiet !no-underline hover:!underline" href="/#precision">Precision &amp; limits</Link></li>
              <li><Link className="link-quiet !no-underline hover:!underline" href="/#data">Data sources</Link></li>
              <li><Link className="link-quiet !no-underline hover:!underline" href="/#faq">FAQ</Link></li>
            </ul>
          </div>

          <div>
            <p className="eyebrow">Sources</p>
            <ul className="mt-4 space-y-2.5 text-sm text-fog">
              <li>
                <a className="link-quiet !no-underline hover:!underline" href="https://population.un.org/wpp/" target="_blank" rel="noreferrer">
                  UN WPP 2024 ↗
                </a>
              </li>
              <li>
                <a className="link-quiet !no-underline hover:!underline" href="https://www.iana.org/time-zones" target="_blank" rel="noreferrer">
                  IANA time zone database ↗
                </a>
              </li>
              <li>
                <a className="link-quiet !no-underline hover:!underline" href="https://www.iso.org/iso-3166-country-codes.html" target="_blank" rel="noreferrer">
                  ISO 3166 country codes ↗
                </a>
              </li>
              <li>
                <a className="link-quiet !no-underline hover:!underline" href="https://population.un.org/wpp/assets/Files/WPP2024_Release-Note-rev1.pdf" target="_blank" rel="noreferrer">
                  WPP 2024 release note ↗
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-white/[0.06] pt-6 text-xs text-fog-dim sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} Life Index. Built with care, and a healthy respect for uncertainty.</p>
          <p>
            Not affiliated with the United Nations. UN data used under CC BY 3.0 IGO.
          </p>
        </div>
      </div>
    </footer>
  );
}
