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
  },
}
