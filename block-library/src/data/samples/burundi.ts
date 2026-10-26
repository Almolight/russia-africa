/** Sample props extracted from Бурунди slide — for visual review */

export const burundiFood = {
  status: 'review' as const,
  sectionTitle: 'Продовольствие и вода',
  headline: 'Основа потребления – маниок',
  info: 'Источники пищевой энергии,\nккал на душу населения в день, 2022 г.',
  countryTotal: 1755,
  africaTotal: 2567,
  countryLabel: 'Бурунди',
  africaLabel: 'Африка',
  // порядок снизу → вверх; цвета/значения из chart XML Бурунди
  segments: [
    { name: 'Прочее', value: 671, color: '#D9D9D9' },
    { name: 'Рис', value: 55, color: '#B3C5CE' },
    { name: 'Сахар', value: 60, color: '#C0DAEE' },
    { name: 'Кукуруза', value: 180, color: '#80B5DC' },
    { name: 'Батат', value: 186, color: '#4190CB' },
    { name: 'Маниок', value: 603, color: '#112C3F' },
  ],
  comment:
    'Более 1,9 млн жителей находятся в продовольственном кризисе. Свыше 85% населения живет за счет натурального земледелия.',
  source: 'Источник: FAO',
  africaColor: '#C0D8EC',
  commentColor: '#CDDEEF',
  width: 560,
}

export const burundiWater = {
  status: 'review' as const,
  headline: 'Доступ к воде – низкий',
  caption:
    'Доступ к улучшенным источникам воды (менее 30 мин. на дорогу туда и обратно), доля населения, 2024 г.',
  // порядок и значения из chart XML Бурунди
  bars: [
    { label: 'Бурунди', value: 0.659, highlight: true },
    { label: 'Африка\nюжнее Сахары', value: 0.675 },
    { label: 'Мир', value: 0.915 },
  ],
  comment:
    'Нехватка воды затрагивает не только домохозяйства, питьевая вода есть лишь в 46% школ и 70% медучреждений.',
  source: 'Источник: ВОЗ',
  barColor: '#8CBCE0',
  highlightColor: '#4190CB',
  commentColor: '#CDDEEF',
  width: 560,
}

export const burundiAgro = {
  status: 'review' as const,
  title: 'Сельское хозяйство',
  subtitle: 'Крупнейшие культуры по объему производства, 2022 г., млн тонн',
  // сверху → вниз; FAO-таблица (млн т): производство / переработка / экспорт
  crops: [
    { name: 'Маниока', production: 2.56, consumption: 2.38, processing: 0.18 },
    { name: 'Бананы', production: 1.27, consumption: 1.27 },
    { name: 'Батат', production: 0.81, consumption: 0.81 },
    { name: 'Прочие овощи', production: 0.51, consumption: 0.51 },
    { name: 'Остальные', production: 1.92, consumption: 0.55, processing: 1.29, export: 0.08 },
  ],
  source: 'Источник: FAO',
  width: 620,
  xMax: 4,
}

export const burundiEnergy = {
  status: 'review' as const,
  title: 'Электроэнергия',
  generationTitle: 'Основные источники энергии - гидроэнергетика и нефтепродукты',
  // слева → направо; chart XML Бурунди
  generation: [
    {
      name: 'Нефтепродукты и прочее ископаемое топливо',
      value: 0.2449,
      color: '#0C1D2A',
    },
    { name: 'Биоэнергетика', value: 0.02041, color: '#4190CB' },
    { name: 'Гидроэнергетика', value: 0.73469, color: '#C0DAEE' },
  ],
  metrics: [
    {
      label: 'Доступ к э/э, % населения',
      value: '20%',
      year: '2024 г.',
      rank: '50/54',
    },
    {
      label: 'Готовят на загрязняющем топливе*, % домохозяйств',
      value: '100%',
      year: '2023 г.',
      rank: '2/54',
      note: '*дрова, уголь, навоз, раст. отходы, керосин',
    },
    {
      label: 'Компании с перебоями в э/э, %',
      value: '94%',
      year: '2025 г.',
      rank: '51/54',
    },
  ],
  sourceLeft: 'Источник: Всемирный банк, ВОЗ',
  sourceRight: 'Источник: Ember, 2024 г.',
  width: 1175,
}

export const burundiPop = {
  status: 'review' as const,
  title: 'Население',
  subtitle: 'Население продолжит расти',
  // снизу → вверх. XML хранит тысячи чел.; ось dispUnits=thousands → здесь млн.
  // подписи: round, формат #,##0. Серия 60+ без подписей (dLbls delete).
  series: [
    { key: 'under15' as const, name: 'Люди до 15 лет', color: '#4190CB', showLabel: true },
    {
      key: 'mid' as const,
      name: 'Люди в возрасте 15-59 лет',
      color: '#80B5DC',
      showLabel: true,
    },
    {
      key: 'over60' as const,
      name: 'Люди старше 60 лет',
      color: '#C0DAEE',
      showLabel: false,
    },
  ],
  years: [
    { year: '2000', under15: 3.12267, mid: 3.09988, over60: 0.24764, medianAge: 14.63 },
    { year: '2025', under15: 6.3289, mid: 7.50257, over60: 0.55853, medianAge: 16.38 },
    { year: '2050', under15: 8.1364, mid: 14.24733, over60: 1.74799, medianAge: 22.52 },
  ],
  medianName: 'Медианный возраст, лет (пр. ось)',
  medianColor: '#000000',
  yMax: 30,
  yTicks: [0, 10, 20, 30],
  ageMax: 45,
  ageTicks: [0, 10, 20, 30, 40],
  source: 'Источник: ООН. World Population Prospects, 2024 г.',
  width: 675,
}

export const burundiEdu = {
  status: 'review' as const,
  title: 'Образование',
  enrollment: [
    {
      label: 'начальным образованием',
      value: '101%',
      year: '2025 г.',
      benchmark: '97%',
      benchmarkLabel: 'среднее по Африке южнее Сахары',
    },
    {
      label: 'средним образованием',
      value: '23%',
      year: '2025 г.',
      benchmark: '46%',
      benchmarkLabel: 'среднее по Африке южнее Сахары',
    },
    {
      label: 'высшим образованием',
      value: '6%',
      year: '2025 г.',
      benchmark: '9,3%',
      benchmarkLabel: 'среднее по Африке южнее Сахары в 2021 г.',
    },
  ],
  govSpend: {
    value: '5% ВВП',
    year: '2025 г.',
    benchmark: '3,3%',
    benchmarkLabel: 'среднее по Африке южнее Сахары в 2023 г.',
    label: 'Гос. расходы\nна образование',
  },
  source: 'Источник: Всемирный банк',
}

export const burundiHealth = {
  status: 'review' as const,
  title: 'Здравоохранение',
  // порядок слева направо, сверху вниз. Переносы — из shape XML (у смертности — по ширине бокса 169px).
  metrics: [
    {
      value: '9,1%',
      label: 'Текущие расходы\nна здравоохранение, % ВВП',
      rank: '6/54',
      year: '2023 г.',
    },
    {
      value: '4,8',
      label: 'СКР\n(детей на женщину)',
      rank: '8/54',
      year: '2024 г.',
    },
    {
      value: '31',
      label: 'Младенческая смертность\n(на 1000 рождений)',
      year: '2024 г.',
      benchmark: '47',
      benchmarkLabel: 'среднее по Африке южнее Сахары в 2024 г.',
    },
    {
      value: '24%',
      label: 'Расходы на здравоохранение\n«из кармана», % текущих расходов',
      rank: '40/54',
      year: '2023 г.',
    },
  ],
  source: 'Источники: Всемирный банк, ЮНИСЕФ, ВОЗ, АфроБР',
  width: 606,
}

export const burundiTopCom = {
  status: 'review' as const,
  title: 'Добывающий сектор',
  info: 'Доля мировой добычи, 2024 г.',
  placeLabel: 'место\nв мире',
  // сверху → вниз; значения chart XML Бурунди (доля, max оси 0.1%)
  items: [
    { name: 'Вольфрам', value: 0.00057, rank: '19-е', showLabel: true },
    { name: 'Тантал', value: 0.00036, rank: '14-е', showLabel: false },
    { name: 'Олово', value: 0.000354, rank: '18-е', showLabel: false },
    { name: 'Золото', value: 0.000111, rank: '84-е', showLabel: false },
    { name: 'РЗМ', value: 0.000035, rank: '13-е', showLabel: false },
    { name: 'Ниобий', value: 0.000008, rank: '10-е', showLabel: false },
    { name: 'Литий', value: 0.000003, rank: '14-е', showLabel: false },
  ],
  xMax: 0.001,
  xTicks: [0, 0.001],
  barColor: '#4190CB',
  source: 'Источник: World Mining',
  width: 606,
}

export const burundiSidebar = {
  directions: [
    'ПРОДОВОЛЬСТВЕННАЯ БЕЗОПАСНОСТЬ И ДОСТУП К ВОДЕ',
    'ДОСТУПНАЯ ЭНЕРГИЯ И ЭНЕРГЕТИЧЕСКАЯ БЕЗОПАСНОСТЬ',
    'ЧЕЛОВЕК',
  ],
}

export const egyptRoads = {
  status: 'review' as const,
  title: 'Автодороги',
  // сверху → вниз. XML cats идут снизу: Прочие … Магистрали.
  // цвета: #173A54 lumMod 75% / lumMod 60%+lumOff 40%.
  // подпись «Прочие» снята (dLbl idx 0 delete). Формат 0%.
  rows: [
    { name: 'Магистрали', paved: 0.9982676012670163, unpaved: 0.0017323987329836976 },
    { name: 'Национальные дороги', paved: 0.9985434697616656, unpaved: 0.0014565302383343637 },
    { name: 'Региональные дороги', paved: 0.16926482425543332, unpaved: 0.8307351757445667 },
    {
      name: 'Прочие дороги',
      paved: 0.04562120406392567,
      unpaved: 0.9543787959360743,
      showLabel: false,
    },
  ],
  note: 'Прим.: Как правило, магистрали и национальные дороги имеют асфальтовое покрытие, остальные – гравийное.',
  width: 492,
}

export const egyptRails = {
  status: 'review' as const,
  title: 'Железные дороги',
  length: '4,2 тыс. км',
  lengthLabel: 'действующих ж/д',
  rank: '3/54',
  rankLabel: 'в Африке',
  statusTitle: 'Все ж/д по текущему статусу',
  // слева → направо; chart XML Египет. Подписи round 0% только у showVal.
  slices: [
    { name: 'активно', value: 0.835744, color: '#C0DAEE', showLabel: true, labelColor: '#000' },
    { name: 'строится', value: 0.000115, color: '#173A54' },
    {
      name: 'не используется',
      value: 0.137138,
      color: '#112C3F',
      showLabel: true,
      labelColor: '#fff',
    },
    { name: 'на реконструкции', value: 0.027004, color: '#2E3F47' },
  ],
  source:
    'Источник: Colombo, S., Pant, R., Young, M.\u00a0et al.\u00a0The African Transport Systems Database – a geospatial database of multi-modal connected networks.\u00a0Sci Data\u00a013, 166 (2026)',
  width: 614,
}

export const egyptPorts = {
  status: 'review' as const,
  title: 'Порты',
  caption: 'В стране действует 17 портов',
  subtitle: 'Три крупнейших порта',
  ports: [
    {
      name: 'Александрия',
      ships: '3 032 судна в год',
      importShare: '29%',
      exportShare: '21%',
      groups: ['Минпродукты', 'Раст. продукты', 'Металлы'],
    },
    {
      name: 'Думьят',
      ships: '2 142 судна в год',
      importShare: '16%',
      exportShare: '15%',
      groups: ['Минпродукты', 'Химпром', 'Раст. продукты'],
    },
    {
      name: 'Эль-Дехейла',
      ships: '1 555 судов в год',
      importShare: '26%',
      exportShare: '8%',
    },
  ],
  width: 606,
}

export const gabonDebt = {
  status: 'review' as const,
  title: 'Финансы',
  caption: 'Уровень внешнего долга в 2024 г. – 27% ВВП',
  // treemap chartEx Габон; подписи round → 4 / 3 / 2 / 8 / 8
  // колонки по убыванию группы: двусторонние, межд. организации, облигации
  columns: [
    {
      cells: [
        { name: 'Китай', value: 0.04, color: '#112C3F', labelColor: '#fff' },
        { name: 'Другие', value: 0.034236860401373276, color: '#112C3F', labelColor: '#fff' },
        { name: 'Франция', value: 0.024864370796182311, color: '#112C3F', labelColor: '#fff' },
      ],
    },
    {
      cells: [
        {
          name: 'Международные\nорганизации',
          value: 0.08473744216888866,
          color: '#80B5DC',
          labelColor: '#fff',
        },
      ],
    },
    {
      cells: [
        { name: 'Облигации', value: 0.08183507968271515, color: '#C0DAEE', labelColor: '#000' },
      ],
    },
  ],
  legend: 'Двусторонние кредиты',
  legendColor: '#112C3F',
  note: 'Прим: Кредиты от международных организаций, как правило, низкорисковые и предоставляются по льготным ставкам',
  source: 'Источник: МВФ',
  width: 530,
}

export const ethiopiaTourism = {
  status: 'review' as const,
  headline: 'Больше всего поездок – из Нигерии и США',
  subtitle: 'Въездные туристические прибытия, доля в %, 2025 г.',
  // chart XML Эфиопия; подписи round → 12/12/6/5/5/60
  // «Прочие»: #FFFFFF lumMod 85% + alpha 72% на белом → #E4E4E4
  slices: [
    { name: 'Нигерия', value: 0.12, color: '#112C3F' },
    { name: 'США', value: 0.12, color: '#4190CB' },
    { name: 'Китай', value: 0.06, color: '#80B5DC' },
    { name: 'Кения', value: 0.05, color: '#C0DAEE' },
    { name: 'Индия', value: 0.05, color: '#B3C5CE' },
    { name: 'Прочие', value: 0.6, color: '#E4E4E4' },
  ],
  totalLabel: 'Всего',
  totalValue: '2,6',
  totalUnit: 'млн чел.',
  note: 'Примечание: Число въездных туристских поездок включает отдых, посещение родственников, шопинг и деловые поездки, но исключает трудовую миграцию.',
  kpis: [
    {
      label: 'Прямой вклад туризма в ВВП, % ВВП',
      value: '3,8%',
      year: '2025 г.',
      benchmark: '3%',
      benchmarkLabel: 'среднее по Африке',
    },
    {
      label: 'Прямой вклад туризма в занятость, % общей занятости',
      value: '2,6%',
      year: '2025 г.',
      benchmark: '2,1%',
      benchmarkLabel: 'среднее по Африке',
    },
  ],
  source: 'Источник: World Travel & Tourism Council',
  width: 1181,
}

export const comorosTourism = {
  status: 'review' as const,
  headline: 'Больше всего поездок из Франции и Реюньона',
  subtitle: 'Въездные туристические прибытия, доля в %, 2025 г.',
  // chart XML Коморы; подписи round → 65/8/6/2/2/17; dLbl 3 и 4 delete
  // «Мадагарска» — как в категориях XML
  slices: [
    { name: 'Франция', value: 0.65, color: '#112C3F' },
    { name: 'Реюньон', value: 0.08, color: '#4190CB' },
    { name: 'Мадагарска', value: 0.06, color: '#80B5DC' },
    { name: 'Великобритания', value: 0.02, color: '#C0DAEE', showLabel: false },
    { name: 'ЮАР', value: 0.02, color: '#B3C5CE', showLabel: false },
    { name: 'Прочие', value: 0.17, color: '#E4E4E4' },
  ],
  totalLabel: 'Всего',
  totalValue: '44',
  totalUnit: 'тыс. чел.',
  note: 'Примечание:\nЧисло въездных туристских поездок включает отдых, посещение родственников, шопинг и деловые поездки, но исключает трудовую миграцию.',
  kpis: [
    {
      label: 'Прямой вклад туризма в ВВП, % ВВП',
      value: '3,9%',
      year: '2025 г.',
      benchmark: '3%',
      benchmarkLabel: 'среднее по Африке',
    },
    {
      label: 'Прямой вклад туризма в занятость, % общей занятости',
      value: '3,3%',
      year: '2025 г.',
      benchmark: '2,1%',
      benchmarkLabel: 'среднее по Африке',
    },
  ],
  source: 'Источник: World Travel & Tourism Council',
  width: 1260,
}

export const ethiopiaImport = {
  status: 'review' as const,
  title: 'Главная группа импорта – продукция\nхимической промышленности',
  info: 'Импорт, 2023\u00a0г.',
  // слева → направо. Кувейт: #C0DAEE alpha 80% на белом → #CDE1F1.
  // Прочие: #D9D9D9 alpha 72% на белом → #E4E4E4.
  // XML cats снизу → вверх (Прочее … Химпром); здесь сверху → вниз.
  series: [
    { key: 'cn', label: 'Китай', color: '#173A54' },
    { key: 'in', label: 'Индия', color: '#4190CB' },
    { key: 'sa', label: 'Саудовская Аравия', color: '#80B5DC' },
    { key: 'us', label: 'США', color: '#C0DAEE' },
    { key: 'kw', label: 'Кувейт', color: '#CDE1F1' },
    { key: 'other', label: 'Прочие', color: '#E4E4E4' },
  ],
  rows: [
    {
      name: 'Химпром',
      shares: [0.2439, 0.1128, 0.0428, 0.0369, 0.0002, 0.5634],
      total: '3855',
    },
    {
      name: 'Машины и оборуд.',
      shares: [0.5321, 0.1102, 0.0008, 0.081, 0, 0.2759],
      total: '3256',
    },
    {
      name: 'Нефтепродукты, газ',
      shares: [0.0061, 0.0052, 0.354, 0.0025, 0.5004, 0.1318],
      total: '2651',
    },
    {
      name: 'Растит. продукты',
      shares: [0.019, 0.204, 0.0027, 0.1907, 0, 0.5836],
      total: '2380',
    },
    {
      name: 'Мех.оборудование',
      shares: [0.454, 0.0416, 0.0003, 0.0897, 0, 0.4144],
      total: '1928',
    },
    {
      name: 'Металлы',
      shares: [0.61836199999999997, 0.090509, 0.0036, 0.008701, 0, 0.278828],
      total: '1302',
    },
    {
      name: 'Текстиль',
      shares: [0.8202, 0.0578, 0.0033, 0.0163, 0, 0.1024],
      total: '649',
    },
    {
      name: 'Древесина',
      shares: [0.3676, 0.1711, 0.0138, 0.029, 0, 0.4185],
      total: '367',
    },
    {
      name: 'Стройматериалы',
      shares: [0.6564, 0.1733, 0.0116, 0.0035, 0, 0.1552],
      total: '201',
    },
    {
      name: 'Прочее',
      shares: [0.777022, 0.025097, 0.0038, 0.017898, 0, 0.176182],
      total: '462',
    },
  ],
  source: 'Источник: UN Comtrade',
  width: 803,
}

export const gabonInvestors = {
  status: 'review' as const,
  title: 'Ключевые инвесторы – Нидерланды и Франция',
  subtitle: 'Основные инвесторы в 2024 г., доля в %',
  // доли из chart XML Габон; подписи round → 36/27/10/10/6/11
  // «Другие страны»: #FFFFFF lumMod 85% + alpha 72% на белом → #E4E4E4
  slices: [
    { name: 'Нидерланды', value: 0.36111, color: '#112C3F' },
    { name: 'Франция', value: 0.27338, color: '#4190CB' },
    { name: 'Индия', value: 0.1038, color: '#80B5DC' },
    { name: 'Маврикий', value: 0.09943, color: '#C0DAEE' },
    { name: 'Марокко', value: 0.05659, color: '#B3C5CE' },
    { name: 'Другие страны', value: 0.10569, color: '#E4E4E4' },
  ],
  source: 'Источник: МВФ',
  width: 560,
}

export const malawiGdp = {
  status: 'review' as const,
  years: ['2021', '2022', '2023', '2024', '2025', '2026', '2027', '2028', '2029', '2030', '2031'],
  // chart XML Малави; АБР — только pt idx 4–6 (2025–2027)
  series: [
    {
      name: 'Малави,\nАБР, май 2026 г.',
      color: '#C0DAEE',
      values: [null, null, null, null, 2.5, 2.2839, 3.3034, null, null, null, null],
    },
    {
      name: 'Малави,\nМВФ, окт. 2026 г.',
      color: '#4190CB',
      values: [4.6, 0.9, 1.9, 1.7, 2.5, 2.6, 2.3, 2.5, 2.7, 3, 3],
    },
    {
      name: 'Африка,\nМВФ, окт. 2026 г.',
      color: '#112C3F',
      values: [4.1, 4.5, 3.4, 3.5, 4.5, 4.6, 4.5, 4.5, 4.7, 4.6, 4.6],
    },
  ],
  // gdp_rect поверх белого читается светло-серым; формула alpha 30% даёт #F4, на слайде плотнее
  band: { x: 116, y: 64, w: 101, h: 206, color: '#E8E8E8' },
  note: [
    'Среднегодовой темп роста в 2021 -2025 гг. составил 2,1%.',
    'В 2025 г. рост ускорился с 1,8% г./г. до 2,7% г./г. Его поддержали услуги, сельское хозяйство, обрабатывающая промышленность, потребление, капитальные расходы и экспорт.',
  ],
  source: 'Источники: Африканский банк развития, МВФ',
  width: 527,
}
