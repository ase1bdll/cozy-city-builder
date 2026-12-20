import type { LevelDef, Reward } from '../types';

const c = (n: number): Reward => ({ t: 'coins', n });
const it = (id: string, n = 1): Reward => ({ t: 'item', id, n });
const land: Reward = { t: 'land', n: 1 };
const inc = (n: number): Reward => ({ t: 'income', n });
const up = (n = 1): Reward => ({ t: 'upgrade', n });

export const LEVELS: LevelDef[] = [
  { n: 1, name: 'Маленькое начало', blurb: 'Скромный участок у реки. Всё только начинается.', rewards: [c(1500), it('coffee', 1)] },
  { n: 2, name: 'Уютное поселение', blurb: 'Первые жители обживают дома, в окнах горит свет.', rewards: [c(2500), it('park_small', 1), land] },
  { n: 3, name: 'Первые магазинчики', blurb: 'На улицах запахло свежим хлебом.', rewards: [c(3000), it('tree_oak', 5), it('lamp', 4)] },
  { n: 4, name: 'Семейный городок', blurb: 'Дети бегают по дворам, родители спокойны.', rewards: [c(3500), it('flowers', 1), inc(3)],
    choice: [[c(3000)], [it('fountain', 1)], [land]], choiceLabels: ['+3 000 монет', 'Фонтан бесплатно', 'Новый участок земли'] },
  { n: 5, name: 'Город цветов', blurb: 'Клумбы расцвели на каждом углу.', rewards: [c(5000), it('tree_sakura', 4), up()] },
  { n: 6, name: 'Зелёный район', blurb: 'Парки и скверы делают воздух чище.', rewards: [c(6000), land, it('lamp', 6)] },
  { n: 7, name: 'Маленький деловой центр', blurb: 'Появились первые настоящие предприниматели.', rewards: [c(8000), it('bench', 4), inc(3)] },
  { n: 8, name: 'Город образования', blurb: 'Школы и библиотеки полны учеников.', rewards: [c(10000), it('school1', 1), up()],
    choice: [[c(6000)], [it('clinic', 1)], [land, c(2000)]], choiceLabels: ['+6 000 монет', 'Поликлиника бесплатно', 'Участок + 2 000 монет'] },
  { n: 9, name: 'Развитая медицина', blurb: 'О здоровье горожан заботятся лучшие врачи.', rewards: [c(12000), it('pharmacy', 1), land] },
  { n: 10, name: 'Город у реки', blurb: 'Набережные и мосты стали символом города.', rewards: [c(15000), it('embank', 1), inc(4), up()] },
  { n: 11, name: 'Торговый район', blurb: 'Витрины сияют, а улицы полны покупателей.', rewards: [c(18000), it('arch', 2), land] },
  { n: 12, name: 'Туристический город', blurb: 'К нам приезжают гости со всей страны.', rewards: [c(22000), it('statue', 1), up(2)],
    choice: [[c(12000)], [it('hotel', 1)], [it('townhall_grand', 1)]], choiceLabels: ['+12 000 монет', 'Гостиница бесплатно', 'Парадная ратуша'] },
  { n: 13, name: 'Город развлечений', blurb: 'Кино, концерты и стадионы по вечерам.', rewards: [c(28000), land, inc(5)] },
  { n: 14, name: 'Современная инфраструктура', blurb: 'Метро, вокзалы и умные светофоры.', rewards: [c(35000), it('tramstop', 3), up(2)] },
  { n: 15, name: 'Большой жилой город', blurb: 'Целые кварталы наполнились жизнью.', rewards: [c(45000), land, it('tree_sakura', 8)] },
  { n: 16, name: 'Город небоскрёбов', blurb: 'Горизонт украсили стеклянные башни.', rewards: [c(60000), it('fountain', 2), inc(5)],
    choice: [[c(40000)], [it('stadium', 1)], [land, land]], choiceLabels: ['+40 000 монет', 'Стадион бесплатно', 'Два участка земли'] },
  { n: 17, name: 'Международный центр', blurb: 'Самолёты приносят в город весь мир.', rewards: [c(80000), land, up(3)] },
  { n: 18, name: 'Большой мегаполис', blurb: 'Город не засыпает ни днём, ни ночью.', rewards: [c(100000), it('tree_oak', 20), inc(6)] },
  { n: 19, name: 'Город мечты', blurb: 'Каждый день — как праздник.', rewards: [c(150000), land, up(3)] },
  { n: 20, name: 'Город будущего', blurb: 'Мечта стала городом. Вы — лучший мэр!', rewards: [c(250000), inc(10)],
    choice: [[c(200000)], [it('amusement', 1)], [it('airport', 1)]], choiceLabels: ['+200 000 монет', 'Парк развлечений', 'Аэропорт бесплатно'] },
];
