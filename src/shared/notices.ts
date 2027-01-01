import type { Habit, Journal } from './day'

export type Notice =
  | { kind: 'cheer' | 'all' | 'plan' | 'planDone' }
  | { kind: 'habit'; habit: Habit }
  | { kind: 'journal'; journal: Journal; added: number; total: number }

export type NoticeLanguage = 'en' | 'es'

const many = (n: number, one: string, other: string) => `${n} ${n === 1 ? one : other}`

const texts = {
  en: {
    cheer: (name: string) => `${name} cheered you on`,
    all: (name: string) => `${name} completed all five habits`,
    plan: (name: string) => `${name} wrote today's plan`,
    planDone: (name: string) => `${name} did today's plan`,
    habit: (name: string, habit: Habit) =>
      `${name} completed ${{ work: 'work', sleep: 'sleep', eat: 'meals', activity: 'activity', meditation: 'meditation' }[habit]}`,
    journal: {
      gratitude: (name: string, n: number) =>
        `${name} wrote ${many(n, 'thing', 'things')} they're grateful for`,
      wins: (name: string, n: number) => `${name} added ${many(n, 'daily win', 'daily wins')}`,
    },
    total: (n: number) => ` (${n} today)`,
  },
  es: {
    cheer: (name: string) => `${name} te animó`,
    all: (name: string) => `${name} completó los cinco hábitos`,
    plan: (name: string) => `${name} escribió el plan de hoy`,
    planDone: (name: string) => `${name} cumplió el plan de hoy`,
    habit: (name: string, habit: Habit) =>
      `${name} completó ${{ work: 'el trabajo', sleep: 'el sueño', eat: 'las comidas', activity: 'la actividad', meditation: 'la meditación' }[habit]}`,
    journal: {
      gratitude: (name: string, n: number) =>
        `${name} escribió ${many(n, 'cosa', 'cosas')} que agradece`,
      wins: (name: string, n: number) => `${name} sumó ${many(n, 'logro', 'logros')}`,
    },
    total: (n: number) => ` (${n} hoy)`,
  },
}

/** What your phone says about your partner. The total only shows if there was more already. */
export function noticeText(notice: Notice, name: string, language: NoticeLanguage): string {
  const t = texts[language]
  if (notice.kind === 'habit') return t.habit(name, notice.habit)
  if (notice.kind !== 'journal') return t[notice.kind](name)
  const { journal, added, total } = notice
  return t.journal[journal](name, added) + (total > added ? t.total(total) : '')
}
