import type {
  GameRole,
  MatchStatus,
  RegistrationStatus,
  TeamRole,
  TournamentFormat,
  TournamentStatus,
} from './types'

export const GAME_ROLES: Record<GameRole, string> = {
  rifler: 'Рифлер',
  sniper: 'Снайпер',
  entry: 'Entry-фраггер',
  support: 'Саппорт',
  lurker: 'Люркер',
  igl: 'Лидер (IGL)',
}

export const TEAM_ROLES: Record<TeamRole, string> = {
  captain: 'Капитан',
  player: 'Основной',
  substitute: 'Запасной',
}

export const FORMATS: Record<TournamentFormat, string> = {
  single_elimination: 'Single Elimination',
  double_elimination: 'Double Elimination',
  round_robin: 'Round Robin',
}

export const TOURNAMENT_STATUS: Record<TournamentStatus, string> = {
  upcoming: 'Скоро',
  registration: 'Регистрация открыта',
  ongoing: 'Идёт',
  finished: 'Завершён',
  cancelled: 'Отменён',
}

export const REGISTRATION_STATUS: Record<RegistrationStatus, string> = {
  pending: 'На рассмотрении',
  approved: 'Одобрена',
  rejected: 'Отклонена',
}

export const MATCH_STATUS: Record<MatchStatus, string> = {
  pending: 'Ожидание',
  scheduled: 'Запланирован',
  live: 'В эфире',
  finished: 'Завершён',
}

export const GAME_MODES = ['Defuse 5x5', 'Team Deathmatch 5x5', 'Defuse 5x5 MR12', 'Allies 5x5']

export const COUNTRIES = [
  'Россия',
  'Беларусь',
  'Казахстан',
  'Украина',
  'Узбекистан',
  'Кыргызстан',
  'Армения',
  'Азербайджан',
  'Грузия',
  'Таджикистан',
  'Молдова',
  'Туркменистан',
  'Другая',
]

export function formatDate(value: string | null | undefined, withTime = true) {
  if (!value) return '—'
  return new Intl.DateTimeFormat('ru-RU', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Moscow' } : {}),
  }).format(new Date(value))
}

export function pluralTeams(n: number) {
  const mod10 = n % 10
  const mod100 = n % 100
  if (mod10 === 1 && mod100 !== 11) return 'команда'
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'команды'
  return 'команд'
}
