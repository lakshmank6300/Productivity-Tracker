import type { LanguageCode, NavSection } from '../types/tracker';

const NAV_LABELS: Record<LanguageCode, Record<NavSection, string>> = {
  EN: {
    today: 'Today',
    work: 'Work',
    calendar: 'Calendar',
    groceries: 'Groceries',
    diet: 'Diet',
    'self-care': 'Self-care',
    fitness: 'Fitness',
    notebook: 'Notebook',
    money: 'Money',
    rules: 'Rules',
    analysis: 'Analysis',
  },
  ES: {
    today: 'Hoy',
    work: 'Trabajo',
    calendar: 'Calendario',
    groceries: 'Compras',
    diet: 'Dieta',
    'self-care': 'Cuidado',
    fitness: 'Fitness',
    notebook: 'Notas',
    money: 'Dinero',
    rules: 'Reglas',
    analysis: 'Análisis',
  },
  FR: {
    today: "Aujourd'hui",
    work: 'Travail',
    calendar: 'Calendrier',
    groceries: 'Courses',
    diet: 'Alimentation',
    'self-care': 'Bien-être',
    fitness: 'Fitness',
    notebook: 'Carnets',
    money: 'Finances',
    rules: 'Règles',
    analysis: 'Analyse',
  },
};

export function getNavLabel(lang: LanguageCode, section: NavSection): string {
  return NAV_LABELS[lang]?.[section] ?? NAV_LABELS.EN[section];
}
