import type { Lang } from './types'

export type UiStrings = {
  choose: string
  startHint: string
  home: string
  back: string
  dirs: string
  dirsHint: string
  soon: string
  soonDirs: string
  all: string
  close: string
  idle: string
  sec: string
  stay: string
  themeCaption: string
  logoAlt: string
}

export const UI: Record<Lang, UiStrings> = {
  ru: {
    choose: 'Выберите страну',
    startHint: 'Коснитесь названия страны, чтобы открыть её карточку',
    home: 'Главная',
    back: 'Назад к стране',
    dirs: 'Направления',
    dirsHint: 'Нажмите, чтобы открыть',
    soon: 'Карточка страны готовится',
    soonDirs: 'Направления появятся после загрузки материалов по стране.',
    all: 'Все страны',
    close: 'Закрыть',
    idle: 'Возврат на главную через',
    sec: 'с',
    stay: 'Остаться',
    themeCaption: 'Поясняющий слайд направления',
    logoAlt: 'Россия — Африка. Москва 2026',
  },
  en: {
    choose: 'Select a country',
    startHint: 'Tap a country name to open its profile',
    home: 'Home',
    back: 'Back to country',
    dirs: 'Focus areas',
    dirsHint: 'Tap to open',
    soon: 'Country profile is being prepared',
    soonDirs: 'Focus areas will appear once the country materials are uploaded.',
    all: 'All countries',
    close: 'Close',
    idle: 'Returning to Home in',
    sec: 's',
    stay: 'Stay',
    themeCaption: 'Thematic brief',
    logoAlt: 'Russia — Africa. Moscow 2026',
  },
  fr: {
    choose: 'Choisissez un pays',
    startHint: 'Touchez le nom d’un pays pour ouvrir sa fiche',
    home: 'Accueil',
    back: 'Retour au pays',
    dirs: 'Axes prioritaires',
    dirsHint: 'Touchez pour ouvrir',
    soon: 'La fiche pays est en préparation',
    soonDirs: 'Les axes apparaîtront après le chargement des documents du pays.',
    all: 'Tous les pays',
    close: 'Fermer',
    idle: 'Retour à l’accueil dans',
    sec: 's',
    stay: 'Rester',
    themeCaption: 'Fiche thématique',
    logoAlt: 'Russie — Afrique. Moscou 2026',
  },
}

/** Холст EN/FR подогнан под RU: та же высота в CSS даёт тот же размер рисунка. */
export function brandLogoSrc(lang: Lang) {
  if (lang === 'en') return '/brand/logo_russia_africa_en_white.png'
  if (lang === 'fr') return '/brand/logo_russia_africa_fr_white.png'
  return '/brand/logo_russia_africa_white.png'
}
