import { Hero } from '@/components/home/hero'
import { StatsStrip } from '@/components/home/stats-strip'
import { UpcomingTournaments } from '@/components/home/upcoming-tournaments'
import { PopularTeams } from '@/components/home/popular-teams'
import { LatestWinners } from '@/components/home/latest-winners'
import { HowItWorks } from '@/components/home/how-it-works'
import { createClient } from '@/lib/supabase/server'
import { platformStats } from '@/lib/queries'

export default async function HomePage() {
  const supabase = await createClient()
  const stats = await platformStats(supabase)
  return (
    <>
      <Hero />
      <StatsStrip stats={stats} />
      <UpcomingTournaments />
      <PopularTeams />
      <LatestWinners />
      <HowItWorks />
    </>
  )
}
