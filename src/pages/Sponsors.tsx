import { useState } from 'react'
import { PageHero, Top } from '@/components/Layout'
import { ArrowIcon, Container, ExternalIcon, Headline, Loading, Reveal } from '@/components/ui'
import { CLUB_EMAIL, sponsorLogo, useSponsors } from '@/lib/data'

function CopyEmail() {
  const [done, setDone] = useState(false)
  return (
    <button
      type="button"
      onClick={() => navigator.clipboard?.writeText(CLUB_EMAIL).then(() => { setDone(true); setTimeout(() => setDone(false), 2000) }).catch(() => {})}
      className="min-h-11 text-sm text-muted hover:text-cream"
    >
      {done ? 'Email address copied' : <>Or copy <span className="font-extrabold text-cream underline">{CLUB_EMAIL}</span></>}
    </button>
  )
}

export default function Sponsors() {
  const { data } = useSponsors()
  return (
    <>
      <Top>
        <PageHero eyebrow="Our sponsors" lines={['Powering']} morph={{ prefix: 'the', words: ['pride.', 'lions.', 'team.', 'club.', 'dream.', 'season.', 'family.', 'future.', 'journey.'] }} ratio={5.061} intro="The local businesses that back the Lions on and off the field." />
      </Top>
      <main id="main">
        <Container className="pt-10 sm:pt-14">
          {!data ? (
            <Loading />
          ) : (
            <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 lg:grid-cols-4">
              {data.map((s, i) => (
                <Reveal key={s.id} delay={i * 0.06}>
                  <article className="flex h-full flex-col overflow-hidden rounded-[20px] bg-navy">
                    <div className="flex h-[190px] items-center justify-center bg-white p-6">
                      <img src={sponsorLogo(s.logo_path)} alt={`${s.name ?? 'Sponsor'} logo`} className="max-h-full max-w-full object-contain" />
                    </div>
                    <div className="flex flex-1 flex-wrap items-center justify-between gap-2 px-5 py-4">
                      <span className="text-[17px] font-extrabold">{s.name}</span>
                      {s.website_url && (
                        <a href={s.website_url} target="_blank" rel="noreferrer" className="flex min-h-11 items-center gap-1 text-sm font-extrabold text-red-soft hover:text-cream">
                          Visit website <ExternalIcon />
                        </a>
                      )}
                    </div>
                  </article>
                </Reveal>
              ))}
            </div>
          )}

          <section className="mt-16 flex flex-col items-start gap-8 rounded-[20px] border-[1.5px] border-red p-7 sm:mt-20 md:flex-row md:items-center md:justify-between md:p-12">
            <div>
              <Headline as="h2" lines={['Back the pride.']} className="text-[52px] text-red-soft sm:text-[64px]" />
              <p className="mt-3 max-w-[520px] text-[17px] leading-relaxed text-mist">
                Want your business on our site and in front of our players and opponents across the GTA? Get in touch.
              </p>
            </div>
            <div className="flex flex-col items-center gap-3 self-stretch md:self-auto">
              <a
                href={`mailto:${CLUB_EMAIL}?subject=${encodeURIComponent('Sponsoring GJ Lions')}`}
                className="flex min-h-14 w-full items-center justify-center gap-4 rounded-full bg-cream py-2 pl-8 pr-2 text-[17px] font-extrabold text-navy-deep no-underline transition-transform hover:-translate-y-0.5 md:w-auto"
              >
                Become a sponsor
                <span aria-hidden="true" className="flex h-11 w-11 items-center justify-center rounded-full bg-red text-white">
                  <ArrowIcon />
                </span>
              </a>
              <CopyEmail />
            </div>
          </section>
        </Container>
      </main>
    </>
  )
}
