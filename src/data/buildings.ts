import type { Art, BDef, Cat, RoadDef, Zone } from '../types';

const defs: BDef[] = [];
function d(id: string, name: string, cat: Cat, w: number, h: number, cost: number, lvl: number, zone: Zone, desc: string, art: Art, x: Partial<BDef> = {}) {
  defs.push({ id, name, cat, w, h, cost, lvl, zone, desc, art, ...x });
}

// ---------- ЖИЛЫЕ ----------
d('house_small', 'Небольшой дом', 'res', 2, 2, 250, 1, 'res', 'Уютный домик с палисадником.',
  { k: 'house', wall: '#f3e6c8', roof: '#c8694b', trim: '#fff8ea', door: '#7a5a3a', floors: 1, roofStyle: 'gable', chimney: true, flowers: true, seed: 1 },
  { residents: 4, upkeep: 2, appeal: 1, maxLvl: 3, ikind: 'tax' });
d('cottage', 'Семейный коттедж', 'res', 2, 2, 480, 2, 'res', 'Просторный дом для большой семьи.',
  { k: 'house', wall: '#cfe6d6', roof: '#6d8f7a', trim: '#f7fbf5', door: '#b4644a', floors: 2, roofStyle: 'hip', balcony: true, flowers: true, seed: 2 },
  { residents: 6, upkeep: 3, appeal: 1, maxLvl: 3, ikind: 'tax' });
d('house2', 'Двухэтажный дом', 'res', 2, 2, 760, 3, 'res', 'Дом с мансардой и цветочным балконом.',
  { k: 'house', wall: '#f5c9ae', roof: '#8c5a4a', trim: '#fff4e6', door: '#4f7a78', floors: 2, roofStyle: 'mansard', balcony: true, flowers: true, chimney: true, seed: 3 },
  { residents: 9, upkeep: 4, appeal: 1, maxLvl: 3, ikind: 'tax' });
d('townhouse', 'Таунхаус', 'res', 3, 2, 1200, 4, 'res', 'Ряд разноцветных домиков.',
  { k: 'row', wall: '#f2b79a', roof: '#7f6a8c', trim: '#fffaf0', floors: 3, roofStyle: 'gable', flowers: true, seed: 4 },
  { residents: 14, upkeep: 6, appeal: 2, maxLvl: 3, ikind: 'tax' });
d('complex_small', 'Малый жилой комплекс', 'res', 3, 3, 2200, 6, 'res', 'Современный дворик с жилыми корпусами.',
  { k: 'block', wall: '#e9dcc0', roof: '#b8c7bb', trim: '#fffdf6', accent: '#6fa8a6', floors: 4, roofStyle: 'flat', balcony: true, flowers: true, seed: 5 },
  { residents: 28, upkeep: 10, appeal: 2, maxLvl: 3, ikind: 'tax' });
d('apartment', 'Многоквартирный дом', 'res', 3, 3, 3800, 8, 'res', 'Надёжный дом на много семей.',
  { k: 'block', wall: '#d7c3a3', roof: '#9aa89f', trim: '#fff7e8', accent: '#c8694b', floors: 5, roofStyle: 'flat', balcony: true, seed: 6 },
  { residents: 48, upkeep: 16, appeal: 1, maxLvl: 3, ikind: 'tax' });
d('zhk', 'Современный ЖК', 'res', 4, 3, 7500, 12, 'res', 'Стеклянные фасады и зелёные террасы.',
  { k: 'block', wall: '#dfe9e6', roof: '#aebfbd', trim: '#ffffff', accent: '#5f9ea0', floors: 7, roofStyle: 'flat', balcony: true, terrace: true, seed: 7 },
  { residents: 90, upkeep: 30, appeal: 3, maxLvl: 3, ikind: 'tax' });
d('elite', 'Элитный жилой комплекс', 'res', 4, 4, 14000, 15, 'res', 'Престижные апартаменты с садом на крыше.',
  { k: 'block', wall: '#f4ecd9', roof: '#c9b98f', trim: '#fffbe9', accent: '#d9a441', floors: 6, roofStyle: 'mansard', balcony: true, terrace: true, flowers: true, arch: true, seed: 8 },
  { residents: 120, upkeep: 46, appeal: 6, maxLvl: 3, ikind: 'tax' });
d('sky_res', 'Жилой небоскрёб', 'res', 3, 3, 24000, 16, 'res', 'Высотка с видом на весь город.',
  { k: 'tower', wall: '#c9dfe6', roof: '#8fb0bd', trim: '#ffffff', accent: '#6fa8a6', floors: 12, roofStyle: 'tower', antenna: true, seed: 9 },
  { residents: 220, upkeep: 70, appeal: 2, maxLvl: 3, ikind: 'tax' });

// ---------- КОММЕРЦИЯ ----------
d('bakery', 'Пекарня', 'com', 2, 2, 420, 1, 'com', 'Тёплый хлеб и булочки каждое утро.',
  { k: 'shop', wall: '#f6d9a8', roof: '#b4644a', trim: '#fff6e0', awning: '#e07a5f', sign: 'ПЕКАРНЯ', floors: 1, roofStyle: 'gable', chimney: true, flowers: true, seed: 11 },
  { income: 30, ikind: 'commerce', upkeep: 5, jobs: 4, svc: { shop: 30 }, maxLvl: 3, appeal: 2 });
d('coffee', 'Кофейня', 'com', 2, 2, 380, 1, 'com', 'Ароматный кофе и столики на террасе.',
  { k: 'shop', wall: '#b9d8c8', roof: '#6d8f7a', trim: '#f8fff9', awning: '#8b5e3c', sign: 'КОФЕ', floors: 1, roofStyle: 'flat', terrace: true, flowers: true, seed: 12 },
  { income: 26, ikind: 'commerce', upkeep: 4, jobs: 4, svc: { shop: 25 }, maxLvl: 3, appeal: 2 });
d('flowers', 'Цветочный магазин', 'com', 2, 2, 520, 3, 'com', 'Букеты и ароматные цветы на любой случай.',
  { k: 'shop', wall: '#f7cfd8', roof: '#8a6a9c', trim: '#fff8fb', awning: '#d96c8c', sign: 'ЦВЕТЫ', floors: 1, roofStyle: 'hip', flowers: true, seed: 13 },
  { income: 30, ikind: 'commerce', upkeep: 4, jobs: 3, svc: { shop: 25 }, appeal: 3, maxLvl: 3 });
d('grocery', 'Продуктовый магазин', 'com', 2, 2, 600, 2, 'com', 'Всё необходимое рядом с домом.',
  { k: 'shop', wall: '#d6e8b8', roof: '#5f8f5a', trim: '#fcfff0', awning: '#4a8a4a', sign: 'ПРОДУКТЫ', floors: 1, roofStyle: 'flat', seed: 14 },
  { income: 42, ikind: 'commerce', upkeep: 7, jobs: 6, svc: { shop: 60 }, maxLvl: 3 });
d('books', 'Книжный магазин', 'com', 2, 2, 700, 4, 'com', 'Запах бумаги и тишина полок.',
  { k: 'shop', wall: '#c8b79a', roof: '#6b4a3a', trim: '#fff3dc', awning: '#7a3b3b', sign: 'КНИГИ', floors: 2, roofStyle: 'gable', seed: 15 },
  { income: 40, ikind: 'commerce', upkeep: 6, jobs: 4, svc: { shop: 30 }, appeal: 2, maxLvl: 3 });
d('clothes', 'Магазин одежды', 'com', 2, 2, 900, 5, 'com', 'Модные новинки каждый сезон.',
  { k: 'shop', wall: '#f0d5e8', roof: '#8a6a8c', trim: '#fffafd', awning: '#b05a9a', sign: 'МОДА', floors: 2, roofStyle: 'flat', seed: 16 },
  { income: 55, ikind: 'commerce', upkeep: 8, jobs: 5, svc: { shop: 45 }, maxLvl: 3 });
d('tea', 'Чайная', 'com', 2, 2, 800, 6, 'com', 'Чай, самовар и душевные разговоры.',
  { k: 'shop', wall: '#e3c9a0', roof: '#2f6f6a', trim: '#fff4d6', awning: '#2f6f6a', sign: 'ЧАЙ', floors: 1, roofStyle: 'hip', terrace: true, seed: 17 },
  { income: 44, ikind: 'commerce', upkeep: 6, jobs: 4, svc: { shop: 30 }, appeal: 3, maxLvl: 3 });
d('pizza', 'Пиццерия', 'com', 2, 2, 950, 5, 'com', 'Дровяная печь и хрустящая пицца.',
  { k: 'shop', wall: '#f4b99a', roof: '#a8483a', trim: '#fff0e0', awning: '#c0392b', sign: 'ПИЦЦА', floors: 1, roofStyle: 'gable', chimney: true, seed: 18 },
  { income: 60, ikind: 'commerce', upkeep: 9, jobs: 6, svc: { shop: 45 }, maxLvl: 3 });
d('restaurant', 'Ресторан', 'com', 3, 2, 2000, 7, 'com', 'Тёплый вечер и вкусный ужин.',
  { k: 'shop', wall: '#e8d3b0', roof: '#7a4a3a', trim: '#fffaf0', awning: '#7a2f3a', sign: 'РЕСТОРАН', floors: 2, roofStyle: 'mansard', terrace: true, seed: 19 },
  { income: 130, ikind: 'commerce', upkeep: 18, jobs: 10, svc: { shop: 60 }, appeal: 3, maxLvl: 3 });
d('sushi', 'Суши-бар', 'com', 2, 2, 1500, 8, 'com', 'Свежие роллы и лёгкая музыка.',
  { k: 'shop', wall: '#2f4a4f', roof: '#1f3a3f', trim: '#e9f2ef', awning: '#c0392b', sign: 'СУШИ', floors: 1, roofStyle: 'hip', seed: 20 },
  { income: 95, ikind: 'commerce', upkeep: 12, jobs: 6, svc: { shop: 40 }, maxLvl: 3 });
d('patisserie', 'Кондитерская', 'com', 2, 2, 1300, 7, 'com', 'Пирожные, как с картинки.',
  { k: 'shop', wall: '#fbe3ea', roof: '#d98aa3', trim: '#ffffff', awning: '#f08aa8', sign: 'СЛАДОСТИ', floors: 1, roofStyle: 'dome', flowers: true, seed: 21 },
  { income: 85, ikind: 'commerce', upkeep: 10, jobs: 5, svc: { shop: 35 }, appeal: 3, maxLvl: 3 });
d('anticafe', 'Антикафе', 'com', 2, 2, 1800, 9, 'com', 'Настольные игры и время вместе.',
  { k: 'shop', wall: '#c9d9f0', roof: '#5a6f9c', trim: '#f5f9ff', awning: '#5a6f9c', sign: 'АНТИКАФЕ', floors: 2, roofStyle: 'flat', seed: 22 },
  { income: 100, ikind: 'commerce', upkeep: 14, jobs: 5, svc: { shop: 40 }, tourists: 3, maxLvl: 3 });
d('gamer', 'Компьютерный клуб', 'com', 3, 2, 2400, 10, 'com', 'Турниры и яркие экраны допоздна.',
  { k: 'shop', wall: '#3f4a6a', roof: '#2a3250', trim: '#cfe0ff', awning: '#7a5fd0', sign: 'CYBER', floors: 2, roofStyle: 'flat', seed: 23 },
  { income: 140, ikind: 'commerce', upkeep: 20, jobs: 8, svc: { shop: 40 }, tourists: 5, maxLvl: 3 });
d('salon', 'Салон красоты', 'com', 2, 2, 1600, 8, 'com', 'Забота о себе — важное дело.',
  { k: 'shop', wall: '#efe0f3', roof: '#9a7ab0', trim: '#fffaff', awning: '#c06aa0', sign: 'САЛОН', floors: 1, roofStyle: 'hip', flowers: true, seed: 24 },
  { income: 100, ikind: 'commerce', upkeep: 12, jobs: 6, svc: { shop: 30 }, appeal: 2, maxLvl: 3 });
d('sportshop', 'Спортивный магазин', 'com', 3, 2, 2200, 9, 'com', 'Всё для активного отдыха.',
  { k: 'shop', wall: '#c8e6f0', roof: '#3f7f9a', trim: '#f4fcff', awning: '#e07a2f', sign: 'СПОРТ', floors: 2, roofStyle: 'flat', seed: 25 },
  { income: 120, ikind: 'commerce', upkeep: 16, jobs: 7, svc: { shop: 50 }, maxLvl: 3 });
d('supermarket', 'Супермаркет', 'com', 4, 3, 5200, 10, 'com', 'Большой магазин с парковкой.',
  { k: 'shop', wall: '#e6efd0', roof: '#6f9f4a', trim: '#fcfff2', awning: '#e07a2f', sign: 'СУПЕРМАРКЕТ', floors: 1, roofStyle: 'flat', seed: 26 },
  { income: 260, ikind: 'commerce', upkeep: 34, jobs: 24, svc: { shop: 220 }, maxLvl: 3 });
d('mall', 'Торговый центр', 'com', 5, 4, 14000, 12, 'com', 'Магазины, кафе и развлечения под одной крышей.',
  { k: 'block', wall: '#f0e2d0', roof: '#a8b8c0', trim: '#ffffff', accent: '#e07a5f', floors: 3, roofStyle: 'flat', sign: 'ТЦ', stripes: true, seed: 27 },
  { income: 620, ikind: 'commerce', upkeep: 80, jobs: 60, svc: { shop: 500 }, tourists: 20, appeal: 3, maxLvl: 3 });
d('cinema', 'Кинотеатр', 'com', 4, 3, 6500, 11, 'com', 'Вечерние сеансы и попкорн.',
  { k: 'shop', wall: '#e8c8c0', roof: '#8a3a4a', trim: '#fff0e8', awning: '#b02a3a', sign: 'КИНО', floors: 2, roofStyle: 'flat', arch: true, seed: 28 },
  { income: 300, ikind: 'commerce', upkeep: 40, jobs: 20, svc: { shop: 80 }, tourists: 12, appeal: 3, maxLvl: 3 });
d('hotel', 'Гостиница', 'com', 4, 3, 9000, 12, 'com', 'Тёплый приём для гостей города.',
  { k: 'block', wall: '#f2e0c0', roof: '#b4644a', trim: '#fffaf0', accent: '#d9a441', floors: 5, roofStyle: 'mansard', sign: 'ОТЕЛЬ', balcony: true, flowers: true, seed: 29 },
  { income: 420, ikind: 'tourism', upkeep: 60, jobs: 30, tourists: 40, appeal: 2, maxLvl: 3 });
d('bizcenter', 'Бизнес-центр', 'com', 3, 3, 16000, 13, 'com', 'Офисы, переговорные и кофе-поинты.',
  { k: 'tower', wall: '#aecbd6', roof: '#6f8f9f', trim: '#e8f4f8', accent: '#3f6f8a', floors: 9, roofStyle: 'flat', antenna: true, seed: 30 },
  { income: 700, ikind: 'business', upkeep: 90, jobs: 120, maxLvl: 3 });

// ---------- ОБРАЗОВАНИЕ ----------
d('kinder', 'Детский сад', 'edu', 2, 2, 900, 3, 'pub', 'Весёлые группы и большая площадка.',
  { k: 'house', wall: '#fbe28c', roof: '#e07a5f', trim: '#fffaf0', door: '#5f9ea0', floors: 1, roofStyle: 'hip', flowers: true, sign: 'САД', seed: 41 },
  { svc: { edu: 40 }, jobs: 6, upkeep: 12, appeal: 2, maxLvl: 2 });
d('school1', 'Начальная школа', 'edu', 3, 2, 1800, 4, 'pub', 'Первые уроки и первые друзья.',
  { k: 'civic', wall: '#e6c79a', roof: '#a8483a', trim: '#fff6e0', door: '#5f7f9a', floors: 2, roofStyle: 'hip', clock: true, seed: 42 },
  { svc: { edu: 150 }, jobs: 14, upkeep: 25, appeal: 2, maxLvl: 2 });
d('school2', 'Средняя школа', 'edu', 3, 3, 4200, 8, 'pub', 'Современная школа с кабинетами и спортзалом.',
  { k: 'civic', wall: '#d9c4a0', roof: '#6a5a8a', trim: '#fff8ea', door: '#a8483a', floors: 3, roofStyle: 'hip', clock: true, seed: 43 },
  { svc: { edu: 400 }, jobs: 30, upkeep: 50, appeal: 2, maxLvl: 2 });
d('college', 'Колледж', 'edu', 4, 3, 8000, 9, 'pub', 'Профессии будущего.',
  { k: 'civic', wall: '#dcc9b0', roof: '#4a6a7a', trim: '#fffaf0', door: '#3f6f8a', floors: 3, roofStyle: 'flat', cols: true, seed: 44 },
  { svc: { edu: 500 }, jobs: 40, upkeep: 70, appeal: 3, maxLvl: 2 });
d('university', 'Университет', 'edu', 5, 4, 22000, 14, 'pub', 'Знания, наука и студенческая жизнь.',
  { k: 'civic', wall: '#e8dcc0', roof: '#4a7a6a', trim: '#fffdf2', door: '#7a4a3a', floors: 4, roofStyle: 'dome', cols: true, clock: true, seed: 45 },
  { svc: { edu: 1200 }, jobs: 100, upkeep: 150, appeal: 6, tourists: 8, maxLvl: 2 });
d('library', 'Библиотека', 'edu', 3, 2, 2400, 5, 'pub', 'Тихое место с огромной коллекцией книг.',
  { k: 'civic', wall: '#c9b79a', roof: '#6b4a3a', trim: '#fff1d6', door: '#4a6a5a', floors: 2, roofStyle: 'gable', cols: true, seed: 46 },
  { svc: { edu: 100 }, jobs: 8, upkeep: 20, appeal: 5, tourists: 5, maxLvl: 2 });

// ---------- МЕДИЦИНА ----------
d('pharmacy', 'Аптека', 'med', 2, 2, 800, 5, 'com', 'Забота о здоровье рядом с домом.',
  { k: 'shop', wall: '#e4f2ea', roof: '#4a9a7a', trim: '#ffffff', awning: '#3f9a6a', sign: 'АПТЕКА', floors: 1, roofStyle: 'flat', seed: 51 },
  { svc: { health: 80 }, income: 22, ikind: 'commerce', jobs: 5, upkeep: 8, maxLvl: 2 });
d('clinic', 'Поликлиника', 'med', 3, 2, 3000, 7, 'pub', 'Приём врачей без очередей.',
  { k: 'civic', wall: '#f0f4f0', roof: '#7fb8a0', trim: '#ffffff', door: '#3f9a8a', floors: 2, roofStyle: 'flat', accent: '#d9534f', seed: 52 },
  { svc: { health: 300 }, jobs: 20, upkeep: 40, appeal: 2, maxLvl: 2 });
d('hospital', 'Больница', 'med', 4, 3, 8500, 9, 'pub', 'Круглосуточная помощь для всех жителей.',
  { k: 'block', wall: '#f2f5f4', roof: '#cfe0dc', trim: '#ffffff', accent: '#d9534f', floors: 4, roofStyle: 'flat', seed: 53 },
  { svc: { health: 900 }, jobs: 60, upkeep: 110, appeal: 2, maxLvl: 2 });
d('medcenter', 'Медицинский центр', 'med', 4, 4, 18000, 14, 'pub', 'Современное оборудование и лучшие врачи.',
  { k: 'tower', wall: '#eef4f6', roof: '#b0d0d8', trim: '#ffffff', accent: '#3f9a9a', floors: 6, roofStyle: 'flat', arch: true, seed: 54 },
  { svc: { health: 2400 }, jobs: 120, upkeep: 220, appeal: 3, maxLvl: 2 });

// ---------- ИНФРАСТРУКТУРА ----------
d('townhall', 'Ратуша', 'inf', 3, 3, 3000, 1, 'pub', 'Сердце города. Здесь работает мэр.',
  { k: 'civic', wall: '#efe3c8', roof: '#4f7a78', trim: '#fffaf0', door: '#7a4a3a', floors: 2, roofStyle: 'tower', clock: true, cols: true, seed: 61 },
  { jobs: 20, upkeep: 0, income: 50, ikind: 'other', appeal: 5, maxLvl: 2 });
d('townhall_grand', 'Парадная ратуша', 'inf', 4, 3, 9000, 99, 'pub', 'Уникальная ратуша — подарок городу.',
  { k: 'civic', wall: '#f6ead0', roof: '#2f6f6a', trim: '#fffdf0', door: '#9a6a3a', floors: 3, roofStyle: 'tower', clock: true, cols: true, arch: true, seed: 62 },
  { jobs: 40, income: 150, ikind: 'other', upkeep: 0, appeal: 10, tourists: 10, maxLvl: 1 });
d('police', 'Полицейский участок', 'inf', 3, 2, 2600, 4, 'pub', 'Порядок и спокойствие на улицах.',
  { k: 'civic', wall: '#d6e0ee', roof: '#3f5f8a', trim: '#f4f8ff', door: '#3f5f8a', floors: 2, roofStyle: 'flat', sign: 'ПОЛИЦИЯ', accent: '#3f6fd0', seed: 63 },
  { svc: { police: 400 }, jobs: 15, upkeep: 40, maxLvl: 2 });
d('fire', 'Пожарная станция', 'inf', 3, 2, 2800, 5, 'pub', 'Всегда готовы прийти на помощь.',
  { k: 'civic', wall: '#e8c6b8', roof: '#a8483a', trim: '#fff2ea', door: '#d9534f', floors: 2, roofStyle: 'hip', sign: 'ПОЖАРНАЯ', arch: true, seed: 64 },
  { svc: { fire: 600 }, jobs: 14, upkeep: 40, maxLvl: 2 });
d('post', 'Почта', 'inf', 2, 2, 1100, 4, 'com', 'Письма, посылки и открытки.',
  { k: 'shop', wall: '#c8dcef', roof: '#3f6f9a', trim: '#f4faff', awning: '#3f6f9a', sign: 'ПОЧТА', floors: 1, roofStyle: 'gable', seed: 65 },
  { jobs: 6, income: 15, ikind: 'other', upkeep: 8, maxLvl: 2 });
d('power', 'Электростанция', 'inf', 4, 3, 3500, 3, 'ind', 'Чистая энергия для города.',
  { k: 'power', wall: '#cfd8dc', roof: '#7a8a90', trim: '#eef3f5', accent: '#e8b83a', seed: 66 },
  { svc: { power: 800 }, jobs: 12, upkeep: 60, appeal: -3 });
d('water', 'Водонапорная станция', 'inf', 2, 2, 1800, 3, 'ind', 'Чистая вода в каждом доме.',
  { k: 'watertower', wall: '#c6dbe0', roof: '#5f8f9f', trim: '#f0fbff', seed: 67 },
  { svc: { water: 800 }, jobs: 6, upkeep: 25 });
d('treatment', 'Очистные сооружения', 'inf', 3, 3, 5500, 8, 'ind', 'Чистые реки и воздух.',
  { k: 'treatment', wall: '#d6dcd0', roof: '#7a9a8a', trim: '#f2f6ee', seed: 68 },
  { svc: { water: 600, waste: 600 }, jobs: 18, upkeep: 70, appeal: 2 });
d('recycling', 'Мусоропереработка', 'inf', 3, 2, 4200, 8, 'ind', 'Сортируем отходы — бережём природу.',
  { k: 'recycling', wall: '#cfe0c0', roof: '#5f8f5a', trim: '#f4fbea', seed: 69 },
  { svc: { waste: 800 }, jobs: 20, income: 40, ikind: 'other', upkeep: 35 });
d('workshop', 'Мастерская', 'inf', 3, 2, 2200, 5, 'ind', 'Столярное и керамическое производство.',
  { k: 'factory', wall: '#d9b78a', roof: '#7a5a4a', trim: '#fff0d6', accent: '#c8694b', floors: 1, chimney: true, seed: 70 },
  { jobs: 35, income: 90, ikind: 'business', upkeep: 15, appeal: -1 });
d('factory', 'Хлебозавод', 'inf', 4, 3, 6000, 9, 'ind', 'Свежая выпечка для всего региона.',
  { k: 'factory', wall: '#e0cfa8', roof: '#8a6a4a', trim: '#fff6dc', accent: '#c8694b', floors: 2, chimney: true, seed: 71 },
  { jobs: 90, income: 260, ikind: 'business', upkeep: 40, appeal: -3 });

// ---------- ОБЩЕСТВЕННЫЕ ----------
d('park_small', 'Небольшой парк', 'pub', 2, 2, 300, 1, 'park', 'Деревья, скамейки и тропинка.',
  { k: 'park', seed: 81 }, { svc: { green: 12 }, appeal: 4, upkeep: 3, tourists: 1, maxLvl: 2 });
d('flower_sq', 'Цветочный сквер', 'pub', 2, 2, 380, 2, 'park', 'Клумбы всех цветов радуги.',
  { k: 'flowersq', seed: 82 }, { svc: { green: 10 }, appeal: 6, upkeep: 3, tourists: 2, maxLvl: 2 });
d('playground', 'Детская площадка', 'pub', 2, 2, 650, 3, 'park', 'Горки, качели и смех.',
  { k: 'playground', seed: 83 }, { svc: { green: 6 }, appeal: 5, upkeep: 4, maxLvl: 2 });
d('fountain', 'Фонтан', 'pub', 2, 2, 900, 4, 'park', 'Журчащая вода — душа площади.',
  { k: 'fountain', seed: 84 }, { appeal: 8, upkeep: 6, tourists: 3, svc: { green: 6 }, maxLvl: 2 });
d('plaza', 'Площадь', 'pub', 3, 3, 1600, 4, 'pub', 'Место встреч, ярмарок и праздников.',
  { k: 'plaza', seed: 85 }, { appeal: 10, upkeep: 8, tourists: 5, income: 20, ikind: 'tourism', maxLvl: 2 });
d('court', 'Спортивная площадка', 'pub', 2, 2, 700, 5, 'park', 'Баскетбол и воркаут на свежем воздухе.',
  { k: 'court', seed: 86 }, { appeal: 4, upkeep: 4, maxLvl: 2 });
d('football', 'Футбольное поле', 'pub', 4, 3, 2000, 6, 'park', 'Газон, трибуны и вечерние матчи.',
  { k: 'field', seed: 87 }, { appeal: 8, upkeep: 10, tourists: 5, maxLvl: 2 });
d('embank', 'Набережная', 'pub', 4, 2, 1400, 6, 'park', 'Прогулочная дорожка вдоль воды. Строится у берега.',
  { k: 'embank', seed: 88 }, { appeal: 9, upkeep: 6, tourists: 6, needWater: true, maxLvl: 2 });
d('pool', 'Бассейн', 'pub', 3, 3, 3500, 8, 'pub', 'Открытый бассейн для всей семьи.',
  { k: 'pool', seed: 89 }, { appeal: 10, income: 60, ikind: 'tourism', upkeep: 20, jobs: 8, maxLvl: 2 });
d('museum', 'Музей', 'pub', 4, 3, 6000, 9, 'pub', 'История города в экспонатах.',
  { k: 'civic', wall: '#e3d6bc', roof: '#6a7a8a', trim: '#fffbee', door: '#6a4a3a', floors: 2, roofStyle: 'flat', cols: true, arch: true, seed: 90 },
  { appeal: 12, income: 120, ikind: 'tourism', upkeep: 30, tourists: 35, jobs: 20, maxLvl: 2 });
d('sportcx', 'Спортивный комплекс', 'pub', 4, 3, 7500, 10, 'pub', 'Залы, дорожки и тренеры.',
  { k: 'complex', seed: 91 }, { appeal: 14, income: 150, ikind: 'tourism', upkeep: 40, tourists: 12, jobs: 25, maxLvl: 2 });
d('concert', 'Концертный зал', 'pub', 4, 3, 10000, 12, 'pub', 'Вечера музыки под куполом.',
  { k: 'civic', wall: '#e8d0d8', roof: '#8a3a5a', trim: '#fff4f6', door: '#5a2a3a', floors: 2, roofStyle: 'dome', cols: true, seed: 92 },
  { appeal: 10, income: 280, ikind: 'tourism', upkeep: 50, tourists: 45, jobs: 35, maxLvl: 2 });
d('stadium', 'Стадион', 'pub', 5, 4, 16000, 13, 'pub', 'Большой стадион для больших побед.',
  { k: 'stadium', seed: 93 }, { appeal: 18, income: 380, ikind: 'tourism', upkeep: 70, tourists: 40, jobs: 60, maxLvl: 2 });
d('aqua', 'Аквапарк', 'pub', 5, 4, 18000, 13, 'pub', 'Горки, бассейны и море улыбок.',
  { k: 'aqua', seed: 94 }, { appeal: 14, income: 420, ikind: 'tourism', upkeep: 80, tourists: 70, jobs: 50, maxLvl: 2 });
d('amusement', 'Парк развлечений', 'pub', 6, 5, 28000, 15, 'pub', 'Колесо обозрения, карусели и сладкая вата.',
  { k: 'amuse', seed: 95 }, { appeal: 20, income: 700, ikind: 'tourism', upkeep: 110, tourists: 120, jobs: 90, maxLvl: 2 });

// ---------- ТРАНСПОРТ ----------
d('busstop', 'Автобусная остановка', 'trn', 1, 1, 150, 2, 'any', 'Уютный навес у дороги.',
  { k: 'busstop', seed: 101 }, { svc: { transit: 100 }, appeal: 1, upkeep: 1, rot: true });
d('tramstop', 'Трамвайная остановка', 'trn', 1, 1, 500, 8, 'any', 'Платформа с красивым навесом.',
  { k: 'tramstop', seed: 102 }, { svc: { transit: 300 }, appeal: 1, upkeep: 2, rot: true });
d('parking', 'Парковка', 'trn', 2, 2, 600, 4, 'trn', 'Места для машин жителей и гостей.',
  { k: 'parking', seed: 103 }, { svc: { transit: 60 }, income: 15, ikind: 'transport', upkeep: 3 });
d('busdepot', 'Автобусное депо', 'trn', 3, 2, 3200, 7, 'trn', 'Здесь ночуют городские автобусы.',
  { k: 'depot', seed: 104 }, { svc: { transit: 600 }, jobs: 20, income: 60, ikind: 'transport', upkeep: 25 });
d('busterm', 'Автовокзал', 'trn', 4, 2, 6500, 10, 'trn', 'Маршруты в соседние города.',
  { k: 'terminal', seed: 105 }, { svc: { transit: 1200 }, jobs: 30, income: 180, ikind: 'transport', upkeep: 40, tourists: 10 });
d('trainst', 'Железнодорожная станция', 'trn', 4, 2, 9000, 11, 'trn', 'Поезда приходят строго по расписанию.',
  { k: 'station', seed: 106 }, { svc: { transit: 2000 }, jobs: 40, income: 300, ikind: 'transport', upkeep: 55, tourists: 30 });
d('metro', 'Станция метро', 'trn', 2, 2, 12000, 14, 'trn', 'Быстрый путь под городом.',
  { k: 'metro', seed: 107 }, { svc: { transit: 4000 }, jobs: 30, income: 250, ikind: 'transport', upkeep: 60 });
d('airport', 'Аэропорт', 'trn', 6, 4, 38000, 17, 'trn', 'Ворота города в большой мир.',
  { k: 'airport', seed: 108 }, { svc: { transit: 4000 }, jobs: 150, income: 900, ikind: 'transport', upkeep: 150, tourists: 160 });

// ---------- УКРАШЕНИЯ ----------
const dec = (id: string, name: string, cost: number, lvl: number, desc: string, k: string, x: Partial<BDef> = {}, w = 1, h = 1) =>
  d(id, name, 'dec', w, h, cost, lvl, 'any', desc, { k, seed: defs.length }, x);
dec('tree_oak', 'Дуб', 60, 1, 'Раскидистая крона дарит тень.', 'tree_oak', { svc: { green: 1 }, appeal: 0.5 });
dec('tree_pine', 'Ель', 60, 1, 'Вечнозелёная красавица.', 'tree_pine', { svc: { green: 1 }, appeal: 0.5 });
dec('tree_birch', 'Берёза', 70, 2, 'Светлая берёзка.', 'tree_birch', { svc: { green: 1 }, appeal: 0.6 });
dec('tree_sakura', 'Сакура', 120, 5, 'Весной цветёт розовыми облаками.', 'tree_sakura', { svc: { green: 1 }, appeal: 1.2 });
dec('bush', 'Кустарник', 30, 1, 'Ухоженный зелёный куст.', 'bush', { appeal: 0.3, svc: { green: 0.5 } });
dec('flowerbed', 'Цветочная клумба', 45, 1, 'Яркие цветы у дороги.', 'flowerbed', { appeal: 0.9 });
dec('bench', 'Скамейка', 50, 1, 'Присядьте и отдохните.', 'bench', { appeal: 0.6, rot: true });
dec('lamp', 'Уличный фонарь', 60, 1, 'Тёплый свет по вечерам.', 'lamp', { appeal: 0.7 });
dec('fence', 'Декоративная ограда', 20, 2, 'Низкий белый заборчик.', 'fence', { appeal: 0.2, rot: true });
dec('fountain_s', 'Малый фонтанчик', 220, 4, 'Маленький фонтан для сквера.', 'fountain_s', { appeal: 2, tourists: 1 });
dec('arch', 'Декоративная арка', 260, 6, 'Арка, увитая розами.', 'arch', { appeal: 2.5 });
dec('statue', 'Статуя', 320, 7, 'Памятник городским героям.', 'statue', { appeal: 3, tourists: 1 });
dec('signpost', 'Указатель', 40, 2, 'Куда пойти? Всё подписано.', 'signpost', { appeal: 0.3, rot: true });
dec('streetcafe', 'Уличное кафе', 180, 3, 'Столики под зонтиками.', 'streetcafe', { appeal: 2, income: 6, ikind: 'commerce', rot: true }, 2, 1);
dec('bikes', 'Велопарковка', 80, 3, 'Велосипеды ждут хозяев.', 'bikes', { appeal: 0.6 });
dec('parkedcar', 'Припаркованный авто', 90, 3, 'Маленький городской автомобиль.', 'parkedcar', { appeal: 0.2, rot: true });

export const BUILDINGS: BDef[] = defs;
export const BMAP: Record<string, BDef> = Object.fromEntries(defs.map(b => [b.id, b]));
export const CATS: { id: Cat; name: string }[] = [
  { id: 'res', name: 'Жильё' }, { id: 'com', name: 'Магазины' }, { id: 'edu', name: 'Образование' },
  { id: 'med', name: 'Медицина' }, { id: 'inf', name: 'Инфраструктура' }, { id: 'pub', name: 'Общественное' },
  { id: 'trn', name: 'Транспорт' }, { id: 'dec', name: 'Украшения' },
];
export const ZONES: { id: Zone; name: string; color: string }[] = [
  { id: 'res', name: 'Жилая', color: '#f2a65a' }, { id: 'com', name: 'Коммерческая', color: '#5aa9f2' },
  { id: 'pub', name: 'Общественная', color: '#b36af2' }, { id: 'ind', name: 'Промышленная', color: '#9a9a9a' },
  { id: 'park', name: 'Парковая', color: '#4fc46a' }, { id: 'trn', name: 'Транспортная', color: '#f2d65a' },
];

export const ROADS: RoadDef[] = [
  { id: 'street', name: 'Городская дорога', cost: 10, bridge: false, car: true, ped: true, lvl: 1, desc: 'Обычная улица с тротуарами.' },
  { id: 'footpath', name: 'Пешеходная дорожка', cost: 6, bridge: false, car: false, ped: true, lvl: 1, desc: 'Мощёная дорожка для прогулок.' },
  { id: 'wide', name: 'Широкая улица', cost: 24, bridge: false, car: true, ped: true, lvl: 4, desc: 'Две полосы в каждую сторону.' },
  { id: 'bike', name: 'Велодорожка', cost: 8, bridge: false, car: false, ped: true, lvl: 3, desc: 'Зелёная полоса для велосипедов.' },
  { id: 'highway', name: 'Магистраль', cost: 45, bridge: false, car: true, ped: false, lvl: 9, desc: 'Скоростная дорога с разделителем.' },
  { id: 'rail', name: 'Железнодорожный путь', cost: 30, bridge: false, car: false, ped: false, lvl: 11, desc: 'Рельсы для поездов.' },
  { id: 'bridge_s', name: 'Малый мост', cost: 90, bridge: true, car: true, ped: true, lvl: 2, desc: 'Небольшой автомобильный мост.' },
  { id: 'bridge_p', name: 'Пешеходный мост', cost: 60, bridge: true, car: false, ped: true, lvl: 2, desc: 'Деревянный мостик для прогулок.' },
  { id: 'bridge_l', name: 'Большой мост', cost: 220, bridge: true, car: true, ped: true, lvl: 8, desc: 'Широкий мост с арками.' },
  { id: 'bridge_d', name: 'Современный мост', cost: 380, bridge: true, car: true, ped: true, lvl: 12, desc: 'Декоративный мост с подсветкой.' },
];
export const RMAP: Record<string, RoadDef> = Object.fromEntries(ROADS.map(r => [r.id, r]));
