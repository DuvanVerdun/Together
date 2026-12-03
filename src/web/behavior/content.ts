// What the Behavior screen SAYS and STARTS WITH. Interface labels live in i18n.ts.
import { createSkill, type Skill } from '../../shared/behavior'
import type { Language } from '../i18n'

interface Leaf {
  /** The condition. */
  title: string
  /** The behavior to try. */
  note: string
  /** Rep goal. */
  target: number
}

interface Starter {
  title: string
  leaves: Leaf[]
}

interface Content {
  headline: [string, string]
  sub: string
  rulesTitle: string
  rules: { lead: string; text: string }[]
  legend: { key: 'C' | 'B' | 'M'; label: string }[]
  /** Used only the first time you open the screen with nothing saved. */
  starter: Starter[]
}

const en: Content = {
  headline: ['Same condition,', 'new behavior.'],
  sub: 'Pick a condition, change what you do, log it, repeat.',
  rulesTitle: "Hormozi's rules",
  rules: [
    { lead: 'Learning', text: ' = same condition, new behavior. Intelligence = speed of learning.' },
    { lead: 'Skill', text: ' = a chain of adapted behaviors.' },
    { lead: 'Deconstruct', text: ' until you reach behaviors you can count.' },
    { lead: 'Define success', text: ': every condition gets a rep goal (M). No tracking, no caring.' },
    { lead: 'Ignore the black box', text: ': log what you did and what happened, not why.' },
    { lead: 'Observe the top 10%', text: ': copy what they do, then study your own top 10% and repeat.' },
    { lead: 'Repetition', text: ': the fastest iteration speed wins over time.' },
  ],
  legend: [
    { key: 'C', label: 'Condition: the situation' },
    { key: 'B', label: 'Behavior: what you do' },
    { key: 'M', label: 'Metric: your rep goal' },
  ],
  starter: [
    {
      title: 'Find a problem people pay for',
      leaves: [
        {
          title: 'I have no idea what to build',
          note: 'DM 10 people in one niche: "What is the most annoying part of X?"',
          target: 10,
        },
        {
          title: 'I have a list of problems',
          note: 'Pick the one people already pay for. Write a one-line offer and send it.',
          target: 5,
        },
      ],
    },
    {
      title: 'Ship the smallest version',
      leaves: [
        {
          title: 'I have an idea worth testing',
          note: 'Build only the one core action. Put it live on a URL this week.',
          target: 4,
        },
        {
          title: 'A user gave me feedback',
          note: 'Fix the single top complaint within 24 hours. Tell them.',
          target: 10,
        },
      ],
    },
    {
      title: 'Get users',
      leaves: [
        {
          title: 'I need my first 100 users',
          note: 'Post 10 short videos. Keep the best hook. Post 10 more like it.',
          target: 10,
        },
        {
          title: 'Nobody knows my app exists',
          note: 'Send 20 DMs with a personal first line. Offer to help, not to sell.',
          target: 100,
        },
      ],
    },
    {
      title: 'Get paid',
      leaves: [
        {
          title: 'A user says "this is nice"',
          note: 'Ask for the card: "Want it for $X a month?" Log the answer.',
          target: 10,
        },
        {
          title: 'A trial ended with no payment',
          note: 'Ask one question: "What stopped you?" Write down their words.',
          target: 10,
        },
      ],
    },
  ],
}

const es: Content = {
  headline: ['Misma condición,', 'nuevo comportamiento.'],
  sub: 'Elige una condición, cambia lo que haces, anótalo y repite.',
  rulesTitle: 'Las reglas de Hormozi',
  rules: [
    {
      lead: 'Aprender',
      text: ' = misma condición, nuevo comportamiento. Inteligencia = velocidad de aprendizaje.',
    },
    { lead: 'Habilidad', text: ' = una cadena de comportamientos adaptados.' },
    { lead: 'Descompón', text: ' hasta llegar a comportamientos que puedas contar.' },
    { lead: 'Define el éxito', text: ': cada condición lleva una meta de reps (M). Sin medir, no importa.' },
    {
      lead: 'Ignora la caja negra',
      text: ': anota lo que hiciste y lo que pasó, no el porqué.',
    },
    {
      lead: 'Observa al 10% superior',
      text: ': copia lo que hacen, luego estudia tu propio 10% superior y repite.',
    },
    { lead: 'Repetición', text: ': la iteración más rápida gana con el tiempo.' },
  ],
  legend: [
    { key: 'C', label: 'Condición: la situación' },
    { key: 'B', label: 'Comportamiento: lo que haces' },
    { key: 'M', label: 'Métrica: tu meta de reps' },
  ],
  starter: [
    {
      title: 'Encontrar un problema por el que la gente paga',
      leaves: [
        {
          title: 'No tengo idea de qué construir',
          note: 'Escríbele a 10 personas de un nicho: "¿Qué es lo más molesto de X?"',
          target: 10,
        },
        {
          title: 'Tengo una lista de problemas',
          note: 'Elige el que la gente ya paga. Escribe una oferta de una línea y envíala.',
          target: 5,
        },
      ],
    },
    {
      title: 'Lanzar la versión más pequeña',
      leaves: [
        {
          title: 'Tengo una idea que vale la pena probar',
          note: 'Construye solo la acción central. Ponla en una URL esta semana.',
          target: 4,
        },
        {
          title: 'Un usuario me dio su opinión',
          note: 'Arregla la queja principal en 24 horas. Avísale.',
          target: 10,
        },
      ],
    },
    {
      title: 'Conseguir usuarios',
      leaves: [
        {
          title: 'Necesito mis primeros 100 usuarios',
          note: 'Publica 10 videos cortos. Quédate con el mejor gancho. Publica 10 más como ese.',
          target: 10,
        },
        {
          title: 'Nadie sabe que mi app existe',
          note: 'Envía 20 mensajes con una primera línea personal. Ofrece ayuda, no vendas.',
          target: 100,
        },
      ],
    },
    {
      title: 'Cobrar',
      leaves: [
        {
          title: 'Un usuario dice "está bueno"',
          note: 'Pide la tarjeta: "¿Lo quieres por $X al mes?" Anota la respuesta.',
          target: 10,
        },
        {
          title: 'Una prueba terminó sin pago',
          note: 'Haz una pregunta: "¿Qué te frenó?" Escribe sus palabras.',
          target: 10,
        },
      ],
    },
  ],
}

export const content: Record<Language, Content> = { en, es }

export const starterSkills = (language: Language): Skill[] =>
  content[language].starter.map((s) =>
    createSkill(s.title, {
      open: true,
      kids: s.leaves.map((l) => createSkill(l.title, { note: l.note, target: l.target })),
    }),
  )
