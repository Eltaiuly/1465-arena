export type GameRole = 'rifler' | 'sniper' | 'entry' | 'support' | 'lurker' | 'igl'
export type TeamRole = 'captain' | 'player' | 'substitute'
export type TournamentFormat = 'single_elimination' | 'double_elimination' | 'round_robin'
export type TournamentStatus = 'upcoming' | 'registration' | 'ongoing' | 'finished' | 'cancelled'
export type RegistrationStatus = 'pending' | 'approved' | 'rejected'
export type MatchStatus = 'pending' | 'scheduled' | 'live' | 'finished'
export type BracketType = 'upper' | 'lower' | 'grand_final' | 'group'

export type Profile = {
  id: string
  username: string
  nickname: string | null
  player_id: string | null
  country: string | null
  game_role: GameRole | null
  bio: string | null
  avatar_url: string | null
  is_admin: boolean
  is_banned: boolean
  wins: number
  losses: number
  created_at: string
}

export type Team = {
  id: string
  name: string
  tag: string
  description: string | null
  logo_url: string | null
  captain_id: string
  wins: number
  losses: number
  tournaments_won: number
  created_at: string
}

export type TeamMember = {
  team_id: string
  user_id: string
  role: TeamRole
  status: 'invited' | 'active'
  created_at: string
}

export type Tournament = {
  id: string
  title: string
  description: string | null
  rules: string | null
  banner_url: string | null
  game_mode: string
  format: TournamentFormat
  status: TournamentStatus
  prize: string | null
  max_teams: number
  start_date: string
  registration_deadline: string
  winner_team_id: string | null
  created_at: string
}

export type RosterEntry = {
  user_id: string
  username: string
  nickname: string
  player_id: string
  role: TeamRole
}

export type Registration = {
  id: string
  tournament_id: string
  team_id: string
  status: RegistrationStatus
  roster: RosterEntry[]
  created_at: string
}

export type Match = {
  id: string
  tournament_id: string
  bracket: BracketType
  round: number
  position: number
  team1_id: string | null
  team2_id: string | null
  score1: number | null
  score2: number | null
  winner_id: string | null
  status: MatchStatus
  scheduled_at: string | null
  next_match_id: string | null
  next_slot: number | null
  loser_next_match_id: string | null
  loser_next_slot: number | null
}

export type Notification = {
  id: string
  type: string
  title: string
  body: string | null
  link: string | null
  is_read: boolean
  created_at: string
}

export type ActionState = { error?: string; success?: string; fieldErrors?: Record<string, string> } | null
