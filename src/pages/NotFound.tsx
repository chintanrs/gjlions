import { Link } from 'react-router-dom'
import { PageHero, Top } from '@/components/Layout'
import { ArrowIcon, Container } from '@/components/ui'

export default function NotFound() {
  return (
    <>
      <Top>
        <PageHero eyebrow="Page not found" lines={['Out of', 'bounds.']} />
      </Top>
      <main id="main">
        <Container className="pt-10">
          <p className="text-lg text-mist">That page doesn't exist, or the player has left the squad.</p>
          <Link to="/" className="mt-6 inline-flex min-h-12 items-center gap-2 rounded-full bg-red px-6 font-extrabold text-white no-underline">Back home <ArrowIcon /></Link>
        </Container>
      </main>
    </>
  )
}
