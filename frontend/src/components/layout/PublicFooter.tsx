import Link from 'next/link';
import { ROUTES } from '@/constants/routes';
import { Icon, Glyph } from '@/components/ui/Icon';
import { LinkedInIcon } from '@/components/ui/Icon';
import { ToastButton } from '@/components/shared/ToastButton';
import { BrandWord } from '@/features/marketing/components/Brand';
import { CONTACT } from '@/features/marketing/data';
import { SubscribeBox } from './SubscribeBox';
import { FEATURES as SWITCHES } from '@/constants/features';

const COLUMNS: Array<[string, Array<[string, string]>]> = [
  ['Product', [['Browse jobs', ROUTES.jobs], ['How it works', ROUTES.howItWorks], ['Job categories', ROUTES.jobs], ['Blog', ROUTES.blog], ['FAQ', ROUTES.faq]]],
  ['For job seekers', [['Sign in', `${ROUTES.login}?as=candidate`], ['Sign up', `${ROUTES.signup}?as=candidate`], ['Saved jobs', `${ROUTES.jobs}?saved=1`], ['Why rôle.', ROUTES.jobSeekers]]],
  ['For employers', [['Sign in', `${ROUTES.login}?as=recruiter`], ['Post a job', `${ROUTES.signup}?as=recruiter`], ['Hire with rôle.', ROUTES.recruiters], ['Founders', ROUTES.recruiters]]],
];

const FEATURES: Array<['shield' | 'user' | 'star', string, string]> = [
  ['shield', 'Verified both ways', 'Every job seeker and recruiter is checked.'],
  ['user', 'Great careers start here', 'Real rôles from real companies.'],
  ['star', 'Hiring, simplified', 'Discover, match, chat and hire in one place.'],
];

/** "Ready to find your rôle?" call to action + the site footer. */
export function PublicFooter() {
  return (
    <>
      <section className="lpcta">
        <h2 className="h-l">
          Ready to find your <BrandWord />?
        </h2>
        <div className="row mt24" style={{ gap: 14, justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link className="btn clay" href={`${ROUTES.signup}?as=candidate`}>
            I am looking for work
          </Link>
          <Link className="btn line" href={`${ROUTES.signup}?as=recruiter`}>
            I am hiring
          </Link>
        </div>
        <p className="lpalt">
          Already have an account?{' '}
          <Link className="link" href={ROUTES.login}>
            Log in
          </Link>
        </p>
      </section>

      <footer className="lpft">
        <div className="lpftin">
          <div className="lpftl">
            <Link href={ROUTES.home}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/assets/logo.svg" alt="rôle." className="lplogo" />
            </Link>
            <p className="lpftag">Where every connection starts with trust.</p>
            {FEATURES.map(([ic, t, s]) => (
              <div className="lpftf" key={t}>
                <span>
                  <Icon name={ic} size={17} />
                </span>
                <div>
                  <b>{t}</b>
                  <small>{s}</small>
                </div>
              </div>
            ))}
            {SWITCHES.newsletter && <SubscribeBox />}
          </div>

          <div className="lpftr">
            <div className="lpftc">
              {COLUMNS.map(([h, links]) => (
                <div key={h}>
                  <h4>{h}</h4>
                  <ul>
                    {links.map(([label, href]) => (
                      <li key={label}>
                        <Link href={href}>{label}</Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
              <div>
                <h4>Company</h4>
                <ul>
                  <li>
                    <Link href={ROUTES.howItWorks}>About us</Link>
                  </li>
                  <li>
                    <ToastButton className="" msg="The full Privacy Policy opens here.">
                      Privacy policy
                    </ToastButton>
                  </li>
                  <li>
                    <ToastButton className="" msg="The full Terms open here.">
                      Terms of service
                    </ToastButton>
                  </li>
                </ul>
              </div>
            </div>
            <div className="lpftc2">
              {CONTACT.address && (
                <div>
                  <h4>Get in touch</h4>
                  <ul className="lpct">
                    <li>
                      <Glyph name="location" />
                      <span>{CONTACT.address}</span>
                    </li>
                  </ul>
                </div>
              )}
              <div>
                <h4>Follow us</h4>
                <div className="lpsoc">
                  <a href={CONTACT.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram">
                    <Glyph name="instagram" />
                  </a>
                  <a href={CONTACT.linkedin} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn">
                    <LinkedInIcon />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="lpftb">
          <span>© 2026 rôle. All rights reserved.</span>
          <span>
            <Icon name="shield" size={13} /> Verified hiring, both ways
          </span>
        </div>
      </footer>
    </>
  );
}
