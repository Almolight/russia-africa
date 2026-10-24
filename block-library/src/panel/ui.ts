import type { Lang } from './types'

export const UI: Record<
  Lang,
  { home: string; back: string; country: string; lead: string; themeCaption: string }
> = {
  ru: {
    home: 'Главная',
    back: 'Назад к стране',
    country: 'Страна',
    lead: 'Выберите страну',
    themeCaption: 'Поясняющий слайд направления',
  },
  en: {
    home: 'Home',
    back: 'Back to country',
    country: 'Country',
    lead: 'Choose a country',
    themeCaption: 'Thematic brief',
  },
  fr: {
    home: 'Accueil',
    back: 'Retour au pays',
    country: 'Pays',
    lead: 'Choisissez un pays',
    themeCaption: 'Fiche thématique',
  },
}
