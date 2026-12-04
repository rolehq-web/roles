/* The rôle. word mark inside headings, in place of the typed word. */

/** "rôle" (or "rôles" with suffix="s") as the logo word. */
export function BrandWord({ suffix = '' }: { suffix?: string }) {
  return (
    <em className="c lpwmw">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="lpwm" src="/assets/logo-word.svg" alt="rôle" />
      {suffix}
    </em>
  );
}

/** "rôle." as the full logo. */
export function BrandLogo() {
  // eslint-disable-next-line @next/next/no-img-element
  return <img className="lpwm" src="/assets/logo.svg" alt="rôle." />;
}
