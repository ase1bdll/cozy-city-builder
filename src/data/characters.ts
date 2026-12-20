import type { Character, EventDef } from '../types';

export const CHARACTERS: Character[] = [
  { id: 'aidar', name: 'Айдар', job: 'Пекарь', bio: 'Вырос в семье пекарей и мечтает, чтобы весь город просыпался от запаха его булочек.', trait: 'Добрый и немного рассеянный', hair: '#2b1d14', skin: '#e0b48a', shirt: '#f4efe6', hairStyle: 'short', female: false, hat: '#f4efe6', hello: 'Здравствуйте, мэр! Я Айдар, пеку хлеб по бабушкиному рецепту.' },
  { id: 'aliya', name: 'Алия', job: 'Студентка', bio: 'Учится на архитектора-эколога и ведёт блог о том, как сделать город добрее.', trait: 'Любознательная и энергичная', hair: '#1f1a1a', skin: '#e6c19a', shirt: '#7aa6d9', hairStyle: 'long', female: true, hello: 'Добрый день! Я Алия. Хочу учиться прямо у нас в городе!' },
  { id: 'daniyar', name: 'Данияр', job: 'Водитель автобуса', bio: 'Знает каждый поворот и каждого пассажира по имени.', trait: 'Спокойный и надёжный', hair: '#3a2a1f', skin: '#dcae82', shirt: '#4f7fa8', hairStyle: 'cap', female: false, hat: '#3f6f8a', hello: 'Привет, мэр! Я Данияр, вожу автобус номер один.' },
  { id: 'maria', name: 'Мария', job: 'Учительница', bio: 'Двадцать лет учит малышей читать и до сих пор помнит каждого выпускника.', trait: 'Терпеливая и мудрая', hair: '#6b4a32', skin: '#f0cfae', shirt: '#b0527a', hairStyle: 'bun', female: true, hello: 'Здравствуйте! Меня зовут Мария. Дети — это будущее нашего города.' },
  { id: 'timur', name: 'Тимур', job: 'Предприниматель', bio: 'Открыл уже три бизнеса и вечно ищет, где открыть четвёртый.', trait: 'Амбициозный и общительный', hair: '#1c1c1c', skin: '#d9a97c', shirt: '#2f4f6f', hairStyle: 'short', female: false, hello: 'Мэр! Тимур к вашим услугам. Давайте сделаем город деловым!' },
  { id: 'elena', name: 'Елена', job: 'Врач', bio: 'Работает в поликлинике и по выходным лечит всех бездомных котов.', trait: 'Заботливая и спокойная', hair: '#8a5a32', skin: '#f2d2b4', shirt: '#9fd0c4', hairStyle: 'bun', female: true, hello: 'Добрый день, мэр. Я Елена, врач. Здоровье горожан — моя забота.' },
  { id: 'sofia', name: 'София', job: 'Флорист', bio: 'Составляет букеты, от которых невозможно не улыбнуться.', trait: 'Мечтательная и яркая', hair: '#c88a5a', skin: '#f5d6bc', shirt: '#e58aa8', hairStyle: 'long', female: true, hello: 'Здравствуйте! Я София. Представляете, сколько тут можно посадить цветов?' },
  { id: 'arman', name: 'Арман', job: 'Архитектор', bio: 'Рисует город в блокноте и никогда не расстаётся с карандашом.', trait: 'Вдумчивый и творческий', hair: '#3a2f2a', skin: '#e2b48c', shirt: '#6a7f5a', hairStyle: 'short', female: false, hello: 'Рад знакомству, мэр. Я Арман, архитектор. Давайте строить красиво.' },
  { id: 'damir', name: 'Дамир', job: 'Спортсмен', bio: 'Бегает по набережной на рассвете и мечтает о собственном стадионе.', trait: 'Упорный и весёлый', hair: '#241a14', skin: '#d8a478', shirt: '#e0603f', hairStyle: 'short', female: false, hello: 'Привет! Я Дамир. Без спорта город — не город!' },
  { id: 'leila', name: 'Лейла', job: 'Хозяйка кафе', bio: 'Её кофе знают даже туристы. Говорит, секрет — в щепотке корицы.', trait: 'Гостеприимная и шумная', hair: '#1a1414', skin: '#e4b890', shirt: '#c9704a', hairStyle: 'long', female: true, hello: 'Заходите в гости, мэр! Я Лейла, у меня всегда есть свежий кофе.' },
  { id: 'roza', name: 'Роза Ивановна', job: 'Садовод', bio: 'Живёт здесь дольше всех и знает, где какая яблоня посажена.', trait: 'Мудрая и ворчливая', hair: '#d8d8d8', skin: '#f0d0b4', shirt: '#8aa86a', hairStyle: 'bun', female: true, hello: 'Ох, новый мэр. Ну здравствуй. Деревья береги — они старше нас обоих.' },
  { id: 'nurlan', name: 'Нурлан', job: 'Пожарный', bio: 'Спасал котов с деревьев чаще, чем тушил пожары, и очень этим гордится.', trait: 'Смелый и скромный', hair: '#2a2420', skin: '#d6a47a', shirt: '#c0392b', hairStyle: 'cap', female: false, hat: '#a8301f', hello: 'Нурлан, пожарная охрана! Не волнуйтесь, мэр, мы на посту.' },
];
export const CMAP: Record<string, Character> = Object.fromEntries(CHARACTERS.map(c => [c.id, c]));

export const EVENTS: EventDef[] = [
  { id: 'city_day', name: 'Праздник города', desc: 'Весь город украшен флажками. Жители гуляют и покупают подарки.', mult: 1.25, visitors: 20, ped: 2, deco: 'flags', reward: 600, days: 3 },
  { id: 'spring_fair', name: 'Весенняя ярмарка', desc: 'Ярмарка с цветами, выпечкой и музыкой.', season: 0, mult: 1.3, visitors: 25, ped: 2, deco: 'flowers', reward: 500, days: 3 },
  { id: 'flower_fest', name: 'Фестиваль цветов', desc: 'Город тонет в цветах и ароматах.', season: 0, mult: 1.2, visitors: 30, ped: 2, deco: 'flowers', reward: 650, days: 3 },
  { id: 'tourists', name: 'Приезд туристов', desc: 'Автобусы привезли гостей — они хотят всё посмотреть.', mult: 1.2, visitors: 60, ped: 3, deco: 'balloons', reward: 700, days: 2 },
  { id: 'sport_fest', name: 'Спортивный фестиваль', desc: 'Забеги, футбол и награждения.', season: 1, mult: 1.2, visitors: 25, ped: 2, deco: 'flags', reward: 600, days: 3 },
  { id: 'contest', name: 'Конкурс красивых районов', desc: 'Жюри оценивает уют и цветы на улицах.', season: 1, mult: 1.15, visitors: 15, ped: 1, deco: 'flowers', reward: 800, days: 3 },
  { id: 'biz_day', name: 'День предпринимателя', desc: 'Скидки и акции в каждом магазине.', mult: 1.35, visitors: 10, ped: 1, deco: 'balloons', reward: 750, days: 2 },
  { id: 'picnic', name: 'Городской пикник', desc: 'Жители выходят в парки с корзинками.', season: 1, mult: 1.15, visitors: 15, ped: 3, deco: 'balloons', reward: 450, days: 2 },
  { id: 'harvest', name: 'Праздник урожая', desc: 'Тыквы, яблоки и пироги на каждом углу.', season: 2, mult: 1.25, visitors: 20, ped: 2, deco: 'lanterns', reward: 650, days: 3 },
  { id: 'mall_open', name: 'Открытие торгового центра', desc: 'Лента, оркестр и скидки для первых посетителей.', mult: 1.4, visitors: 40, ped: 2, deco: 'balloons', reward: 900, days: 2 },
  { id: 'winter_fair', name: 'Зимняя ярмарка', desc: 'Горячий чай, гирлянды и снег.', season: 3, mult: 1.3, visitors: 30, ped: 2, deco: 'lanterns', reward: 800, days: 3 },
];
export const EMAP: Record<string, EventDef> = Object.fromEntries(EVENTS.map(e => [e.id, e]));
