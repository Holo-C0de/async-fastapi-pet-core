import { type ReactNode, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';

interface FirstAidModalProps {
  onClose: () => void;
  initialMode?: 'emergency' | 'stray';
}

interface Scenario {
  id: string;
  title: string;
  icon: ReactNode;
  dos: ReactNode[];
  donts: ReactNode[];
}

interface AnimalGuide {
  id: string;
  title: string;
  scenarios: Scenario[];
}

// Иконки (чтобы не дублировать код)
const IconCatch = <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor"><path d="M12 2a7 7 0 0 1 7 7c0 2.4-1.2 4.2-2.6 5.6-.9.9-1.4 1.9-1.4 3.1V19a3 3 0 0 1-6 0v-1.3c0-1.2-.5-2.2-1.4-3.1C6.2 13.2 5 11.4 5 9a7 7 0 0 1 7-7zm-2 8.5A1.5 1.5 0 1 0 8.5 9 1.5 1.5 0 0 0 10 10.5zm5.5 0A1.5 1.5 0 1 0 14 9a1.5 1.5 0 0 0 1.5 1.5z" /></svg>;
const IconTrauma = <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor"><path d="M12 2 4 6v6c0 5 3.4 9.4 8 10 4.6-.6 8-5 8-10V6l-8-4zm-1 7h2v3h3v2h-3v3h-2v-3H8v-2h3V9z" /></svg>;
const IconPoison = <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor"><path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm-3 7a1.5 1.5 0 1 1-1.5 1.5A1.5 1.5 0 0 1 9 9zm6 0a1.5 1.5 0 1 1-1.5 1.5A1.5 1.5 0 0 1 15 9zm-5.3 8.5L8.5 15.8A5.5 5.5 0 0 1 12 14.5a5.5 5.5 0 0 1 3.5 1.3l-1.2 1.7A3.5 3.5 0 0 0 12 16.5a3.5 3.5 0 0 0-2.3 1z" /></svg>;
const IconHeat = <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor"><path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm0 18a8 8 0 1 1 8-8 8 8 0 0 1-8 8zm-1-5h2v2h-2zm0-8h2v6h-2z" /></svg>;
const IconCold = <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor"><path d="M22 11h-4.2l3-3-1.4-1.4-4.4 4.4h-2.6V8.4l4.4-4.4L15.4 2.6l-3 3V1h-2v4.6l-3-3L6 4l4.4 4.4v2.6H7.8L3.4 6.6 2 8l3 3H1v2h4l-3 3 1.4 1.4 4.4-4.4h2.6v2.6L8 20l1.4 1.4 3-3V23h2v-4.6l3 3L18.6 20l-4.4-4.4v-2.6h2.6l4.4 4.4L22.6 16l-3-3H22v-2z" /></svg>;
const IconFood = <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor"><path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm1 15h-2v-2h2zm0-4h-2V7h2z" /></svg>;

// --- ЕДИНАЯ БАЗА ЗНАНИЙ ---
const ANIMAL_GUIDES: Record<string, AnimalGuide> = {
  fox: {
    id: 'fox',
    title: 'Лиса',
    scenarios: [
      {
        id: 'catch',
        title: 'Испуганная или сбежавшая лиса',
        icon: IconCatch,
        dos: [
          <><strong>Присядьте и отвернитесь вбок.</strong> Прямой взгляд лиса считывает как атаку хищника.</>,
          <><strong>Используйте плотное одеяло.</strong> Накиньте ткань сверху, мягко прижмите зверя к земле и заверните вместе с лапами.</>,
          <><strong>Только жёсткая переноска.</strong> Тканевую сумку лиса порвёт когтями за минуту. Нужна пластиковая с металлической решёткой.</>,
          <><strong>Подманивайте едой.</strong> Используйте знакомый запах (сырое мясо) без резких выпадов рукой.</>,
        ],
        donts: [
          <><strong>Не тяните за хвост.</strong> Кожа крепится слабо, при рывке сойдёт «чулком» (дегловинг) — это тяжёлая хирургическая травма.</>,
          <><strong>Не бегите за ней.</strong> В панике лиса развивает скорость до 50 км/ч и может выбежать на проезжую часть.</>,
          <><strong>Не надевайте намордник.</strong> Лиса охлаждается только через пасть. В глухом наморднике она задохнётся или получит тепловой удар. Плюс это спровоцирует укус.</>,
        ],
      },
      {
        id: 'trauma',
        title: 'Травмы, падения и кровотечение',
        icon: IconTrauma,
        dos: [
          <><strong>Прямое давление.</strong> Прижмите рану чистой плотной тканью и держите непрерывно 5–10 минут, не отпуская для проверки.</>,
          <><strong>Жгут на лапу.</strong> При сильном кровотечении наложите жгут выше раны и обязательно запишите точное время наложения.</>,
          <><strong>Ровная поверхность.</strong> При падении с высоты или ударе машиной переносите лису на доске или картоне, чтобы не сместить позвоночник.</>,
          <><strong>Ветпаспорт.</strong> Возьмите документы. Без отметки о бешенстве многие клиники не примут лису с травмой.</>,
        ],
        donts: [
          <><strong>Не накладывайте жгут на шею/туловище.</strong> Это пережмёт сосуды и приведёт к смерти.</>,
          <><strong>Не вынимайте застрявшие предметы.</strong> Зафиксируйте их валиками из бинта вокруг.</>,
          <><strong>Никаких человеческих обезболивающих!</strong> Ибупрофен, кеторол, парацетамол и аспирин вызывают у лис мгновенное желудочное кровотечение и отказ почек.</>,
        ],
      },
      {
        id: 'poison',
        title: 'Отравление и инородные тела',
        icon: IconPoison,
        dos: [
          <><strong>Сфотографируйте упаковку.</strong> Зафиксируйте время и остатки вещества/растения, которое съела лиса.</>,
          <><strong>Смойте с шерсти.</strong> Если яд попал на лапы или шерсть, смойте его тёплой водой с детским мылом (15 минут), чтобы лиса не слизала его при вылизывании.</>,
          <><strong>Промойте глаза.</strong> Чистой водой или физраствором 15 минут.</>,
          <><strong>Срочно в стационар.</strong> Обмен веществ у лис быстрый — при слюнотечении, судорогах или шаткой походке интоксикация развивается за считанные часы.</>,
        ],
        donts: [
          <><strong>Не вызывайте рвоту.</strong> Особенно при проглатывании бытовой химии, кислот, щелочей или острых костей — это порвёт пищевод.</>,
          <><strong>Не отпаивайте молоком, маслом или водкой.</strong> Жиры ускоряют всасывание многих ядов в кровь.</>,
          <><strong>Не ждите «пока само пройдёт».</strong> Лисы очень чувствительны к токсинам.</>,
        ],
      },
      {
        id: 'heat',
        title: 'Тепловой удар (Критично для лис в шубе)',
        icon: IconHeat,
        dos: [
          <><strong>В тень и прохладу.</strong> Немедленно перенесите лису в тень или прохладное проветриваемое помещение.</>,
          <><strong>Смачивайте водой.</strong> Прохладной (не ледяной!) водой подушечки лап, внутреннюю поверхность ушей и живот.</>,
          <><strong>Приток воздуха.</strong> Вентилятор, открытое окно, обмахивание. Поставьте миску с водой комнатной температуры.</>,
          <><strong>Проверьте дёсны.</strong> Ярко-красные или синюшные дёсны и тяжёлое хриплое дыхание требуют срочной капельницы у врача.</>,
        ],
        donts: [
          <><strong>Не обливайте ледяной водой и не кладите на лёд.</strong> Резкий спазм сосудов заблокирует отдачу тепла и приведёт к отёку лёгких.</>,
          <><strong>Не накрывайте мокрым полотенцем целиком.</strong> Оно быстро нагреется от тела и создаст эффект парника.</>,
        ],
      },
      {
        id: 'cold',
        title: 'Переохлаждение и обморожение',
        icon: IconCold,
        dos: [
          <><strong>В тепло и сухость.</strong> Перенесите лису в тёплое сухое помещение и укройте сухим флисовым пледом.</>,
          <><strong>Согревайте постепенно.</strong> Прижмите к себе или положите рядом грелки с тёплой водой (40–42 °C), обязательно обернув их в 2–3 слоя полотенца.</>,
          <><strong>Тёплое питьё.</strong> Предложите тёплое питьё только если лиса в полном сознании и уверенно держит голову.</>,
        ],
        donts: [
          <><strong>Не растирайте уши, лапы и хвост снегом, спиртом или тканью.</strong> Это разрушает обмороженные сосуды и вызывает некроз.</>,
          <><strong>Не используйте фен, обогреватель в упор или горячую воду.</strong> У переохлаждённого животного снижена чувствительность, оно получит глубокие ожоги.</>,
        ],
      },
      {
        id: 'food',
        title: 'Токсичные продукты и препараты',
        icon: IconFood,
        dos: [
          <><strong>Только вода и отварная курица.</strong> Если вы нашли домашнюю лису и ждёте хозяина, предложите ей только чистую воду и небольшую порцию отварной курицы/индейки без костей и специй.</>,
          <><strong>Сверяйте дозировки.</strong> При обработке от паразитов строго сверяйте дозировку с врачом-экзотологом.</>,
        ],
        donts: [
          <><strong>Запрещено кормить:</strong> шоколадом, виноградом и изюмом, луком, чесноком, авокадо, трубчатыми варёными костями, жирной свининой и продуктами с ксилитом.</>,
          <><strong>Не применяйте капли и таблетки для собак наугад.</strong> Лисы чувствительны к ряду противопаразитарных компонентов (включая высокие дозы ивермектина и перметрина) — это смертельно.</>,
        ],
      },
    ],
  },
  dog: {
    id: 'dog',
    title: 'Собака',
    scenarios: [
      {
        id: 'catch',
        title: 'Поимка и фиксация',
        icon: IconCatch,
        dos: [
          <><strong>Следите за языком тела.</strong> Если хвост поджат, уши назад, рычит — не подходите. Бросайте лакомства на пол.</>,
          <><strong>Используйте поводок или шарф.</strong> Сделайте петлю и аккуратно накиньте на шею, чтобы зафиксировать.</>,
          <><strong>Проверьте ошейник.</strong> На нем может быть номер телефона или жетон.</>,
          <><strong>Ищите чип.</strong> Любая ветклиника или приют бесплатно проверят наличие микрочипа.</>,
        ],
        donts: [
          <><strong>Не тяните к морде.</strong> Протянутая рука может быть воспринята как угроза.</>,
          <><strong>Не кричите.</strong> Громкие звуки пугают и без того перепуганное животное.</>,
          <><strong>Не берите голыми руками при агрессии.</strong> Используйте одеяло или сетку.</>,
        ]
      },
      {
        id: 'trauma',
        title: 'Травмы и кровотечение',
        icon: IconTrauma,
        dos: [
          <><strong>Прямое давление.</strong> Прижмите рану чистой тканью и держите 5-10 минут.</>,
          <><strong>Жгут на лапу.</strong> При сильном кровотечении наложите выше раны и запишите время.</>,
          <><strong>Ровная поверхность.</strong> Переносите на доске или картоне при подозрении на перелом.</>,
        ],
        donts: [
          <><strong>Не вынимайте застрявшие предметы.</strong> Зафиксируйте их валиками из бинта вокруг.</>,
          <><strong>Никаких человеческих обезболивающих!</strong> Ибупрофен и парацетамол смертельны.</>,
        ]
      },
      {
        id: 'poison',
        title: 'Отравление',
        icon: IconPoison,
        dos: [
          <><strong>Сфотографируйте упаковку.</strong> Зафиксируйте время и остатки вещества.</>,
          <><strong>Смойте с шерсти.</strong> Тёплой водой с мылом 15 минут.</>,
          <><strong>Срочно в клинику.</strong> При судорогах или слюнотечении.</>,
        ],
        donts: [
          <><strong>Не вызывайте рвоту.</strong> При химии это порвёт пищевод.</>,
          <><strong>Не давайте молоко.</strong> Жиры ускоряют всасывание ядов.</>,
        ]
      },
      {
        id: 'food',
        title: 'Токсичные продукты',
        icon: IconFood,
        dos: [
          <><strong>Только вода.</strong> Не кормите без указания врача.</>,
        ],
        donts: [
          <><strong>Запрещено:</strong> шоколад, виноград, изюм, лук, чеснок, авокадо, трубчатые кости, ксилит.</>,
        ]
      }
    ]
  },
  cat: {
    id: 'cat',
    title: 'Кошка',
    scenarios: [
      {
        id: 'catch',
        title: 'Поимка и фиксация',
        icon: IconCatch,
        dos: [
          <><strong>Оцените обстановку.</strong> Если кошка напугана, не бегите за ней. Присядьте и позовите тихим голосом.</>,
          <><strong>Используйте переноску.</strong> Если кошка идет в руки, посадите в переноску или плотную сумку. Заверните в полотенце, если сопротивляется.</>,
          <><strong>Проверьте на ошейник и чип.</strong> Если есть ошейник — позвоните по номеру. Отвезите в ветклинику, чтобы проверить чип (это бесплатно).</>,
          <><strong>Изолируйте.</strong> Поместите в отдельную комнату или ванную, если у вас есть свои животные. Дайте воду.</>,
        ],
        donts: [
          <><strong>Не берите за шкирку.</strong> Взрослую кошку можно травмировать. Поддерживайте под грудь и попу.</>,
          <><strong>Не давайте молоко.</strong> У взрослых кошек оно вызывает расстройство желудка.</>,
          <><strong>Не приносите к своим питомцам без карантина.</strong> Блохи, лишай и вирусы передаются мгновенно.</>,
        ]
      },
      {
        id: 'trauma',
        title: 'Травмы и кровотечение',
        icon: IconTrauma,
        dos: [
          <><strong>Прямое давление.</strong> Прижмите рану чистой тканью и держите 5-10 минут.</>,
          <><strong>Ровная поверхность.</strong> Переносите на доске или картоне.</>,
        ],
        donts: [
          <><strong>Не вынимайте предметы.</strong> Зафиксируйте их валиками.</>,
          <><strong>Никаких человеческих обезболивающих!</strong> Парацетамол смертелен для кошек.</>,
        ]
      },
      {
        id: 'poison',
        title: 'Отравление',
        icon: IconPoison,
        dos: [
          <><strong>Сфотографируйте упаковку.</strong> Зафиксируйте время и остатки вещества.</>,
          <><strong>Смойте с шерсти.</strong> Тёплой водой с мылом 15 минут.</>,
        ],
        donts: [
          <><strong>Не вызывайте рвоту.</strong> При химии это порвёт пищевод.</>,
          <><strong>Не давайте молоко.</strong> Жиры ускоряют всасывание ядов.</>,
        ]
      },
      {
        id: 'food',
        title: 'Токсичные продукты',
        icon: IconFood,
        dos: [
          <><strong>Только вода.</strong> Не кормите без указания врача.</>,
        ],
        donts: [
          <><strong>Запрещено:</strong> шоколад, лук, чеснок, виноград, изюм, ксилит.</>,
        ]
      }
    ]
  },
  bird: {
    id: 'bird',
    title: 'Птица (попугай, голубь и др.)',
    scenarios: [
      {
        id: 'catch',
        title: 'Поимка и фиксация',
        icon: IconCatch,
        dos: [
          <><strong>Накиньте легкую ткань.</strong> Птицы пугаются резких движений. Накиньте куртку или полотенце, чтобы аккуратно взять.</>,
          <><strong>Посадите в коробку.</strong> Возьмите картонную коробку с отверстиями для воздуха. Внутрь постелите бумажные полотенца.</>,
          <><strong>Поставьте в тихое темное место.</strong> Стресс убивает птиц. Накройте коробку тканью и не трясите.</>,
          <><strong>Не кормите насильно.</strong> Предложите воду в неглубокой плошке. Еду давайте только после консультации с врачом.</>,
        ],
        donts: [
          <><strong>Не берите голыми руками.</strong> У попугаев мощный клюв, а у голубей могут быть паразиты.</>,
          <><strong>Не сажайте в клетку с другими птицами.</strong> Риск заражения инфекциями.</>,
          <><strong>Не используйте стеклянные аквариумы.</strong> Птица может разбиться или задохнуться.</>,
        ]
      },
      {
        id: 'trauma',
        title: 'Травмы',
        icon: IconTrauma,
        dos: [
          <><strong>Обеспечьте покой.</strong> Посадите в темную коробку.</>,
          <><strong>Срочно к врачу.</strong> Птицы очень хрупкие.</>,
        ],
        donts: [
          <><strong>Не промывайте раны самостоятельно.</strong> Это может навредить.</>,
        ]
      },
      {
        id: 'poison',
        title: 'Отравление',
        icon: IconPoison,
        dos: [
          <><strong>Срочно к врачу.</strong> Птицы умирают от интоксикации очень быстро.</>,
        ],
        donts: [
          <><strong>Не давайте молоко или масло.</strong></>,
        ]
      },
      {
        id: 'food',
        title: 'Токсичные продукты',
        icon: IconFood,
        dos: [
          <><strong>Только вода.</strong></>,
        ],
        donts: [
          <><strong>Запрещено:</strong> авокадо, шоколад, кофеин, алкоголь, лук, чеснок, соленая еда.</>,
        ]
      }
    ]
  },
  rodent: {
    id: 'rodent',
    title: 'Грызун (хомяк, кролик)',
    scenarios: [
      {
        id: 'catch',
        title: 'Поимка и фиксация',
        icon: IconCatch,
        dos: [
          <><strong>Возьмите коробку.</strong> Подойдет небольшая картонная коробка с дырками. Не используйте стеклянные банки.</>,
          <><strong>Действуйте аккуратно.</strong> Грызуны хрупкие. Берите их двумя руками, прижимая лапки к телу.</>,
          <><strong>Поставьте воду.</strong> В неглубокую крышку налейте воду (не глубоко, чтобы не утонул!).</>,
          <><strong>Ищите хозяина.</strong> Кролики и хомяки часто сбегают из квартир. Расклейте объявления у подъездов.</>,
        ],
        donts: [
          <><strong>Не берите за уши или хвост.</strong> Это причиняет боль и может привести к травме позвоночника.</>,
          <><strong>Не кормите человеческой едой.</strong> Сладкое, соленое и молоко смертельно опасны для грызунов.</>,
          <><strong>Не оставляйте на солнце.</strong> В картонной коробке животное может перегреться.</>,
        ]
      },
      {
        id: 'trauma',
        title: 'Травмы',
        icon: IconTrauma,
        dos: [
          <><strong>Покой.</strong> Посадите в темное место.</>,
          <><strong>Срочно к врачу.</strong> Переломы у грызунов лечатся только специалистом.</>,
        ],
        donts: [
          <><strong>Не пытайтесь зафиксировать конечность самостоятельно.</strong></>,
        ]
      },
      {
        id: 'poison',
        title: 'Отравление',
        icon: IconPoison,
        dos: [
          <><strong>Срочно к врачу.</strong></>,
        ],
        donts: [
          <><strong>Не вызывайте рвоту.</strong></>,
        ]
      },
      {
        id: 'food',
        title: 'Токсичные продукты',
        icon: IconFood,
        dos: [
          <><strong>Только вода.</strong></>,
        ],
        donts: [
          <><strong>Запрещено:</strong> сладкое, соленое, молоко, шоколад, авокадо, лук, чеснок.</>,
        ]
      }
    ]
  },
  other: {
    id: 'other',
    title: 'Другое / Рептилия',
    scenarios: [
      {
        id: 'catch',
        title: 'Поимка и фиксация',
        icon: IconCatch,
        dos: [
          <><strong>Изолируйте и обеспечьте покой.</strong> Посадите в контейнер или коробку, поставьте в темное место.</>,
          <><strong>Не трясите и не грейте.</strong> Для рептилий и экзотики перегрев или переохлаждение смертельны. Оставьте при комнатной температуре.</>,
          <><strong>Свяжитесь со специалистом.</strong> Срочно ищите врача-экзотолога или специализированный приют.</>,
        ],
        donts: [
          <><strong>Не берите голыми руками.</strong> Неизвестные животные могут быть ядовитыми или переносить инфекции.</>,
          <><strong>Не пытайтесь насильно поить.</strong> Животное может захлебнуться.</>,
          <><strong>Не отпускайте на волю.</strong> Домашние экзоты не выживают в дикой природе.</>,
        ]
      },
      {
        id: 'trauma',
        title: 'Травмы',
        icon: IconTrauma,
        dos: [
          <><strong>Покой.</strong> Не трясите.</>,
          <><strong>Срочно к экзотологу.</strong></>,
        ],
        donts: [
          <><strong>Не обрабатывайте раны самостоятельно.</strong></>,
        ]
      },
      {
        id: 'poison',
        title: 'Отравление',
        icon: IconPoison,
        dos: [
          <><strong>Срочно к экзотологу.</strong></>,
        ],
        donts: [
          <><strong>Не вызывайте рвоту.</strong></>,
        ]
      },
      {
        id: 'food',
        title: 'Токсичные продукты',
        icon: IconFood,
        dos: [
          <><strong>Только вода.</strong></>,
        ],
        donts: [
          <><strong>Не кормите человеческой едой.</strong></>,
        ]
      }
    ]
  }
};

export default function FirstAidModal({ onClose }: FirstAidModalProps) {
  const navigate = useNavigate();
  const [selectedAnimal, setSelectedAnimal] = useState<string>('fox');

  const handleGoToCreate = () => {
    onClose();
    navigate('/create?type=found');
  };

  const guide = ANIMAL_GUIDES[selectedAnimal];

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/80 p-2 sm:p-4" onClick={onClose}>
      <div
        className="relative flex h-full max-h-[95vh] w-full max-w-5xl flex-col rounded-2xl border border-zinc-800 bg-[#1C212B] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Шапка */}
        <div className="shrink-0 rounded-t-2xl border-b border-zinc-800 bg-[#1C212B]/95 p-4 backdrop-blur sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="text-xl font-bold text-white sm:text-2xl">Первая помощь животному</h3>
              <p className="mt-1 text-sm text-zinc-400">Безопасные алгоритмы действий до визита к врачу.</p>
            </div>
            <button onClick={onClose} className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/5 hover:text-white" aria-label="Закрыть">
              <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor"><path d="M18.3 5.7 12 12l6.3 6.3-1.4 1.4L10.6 13.4 4.3 19.7 2.9 18.3 9.2 12 2.9 5.7 4.3 4.3l6.3 6.3 6.3-6.3z" /></svg>
            </button>
          </div>

          {/* Выпадающий список */}
          <div className="mt-4">
            <label className="mb-2 block text-sm font-bold text-white">Выберите животное:</label>
            <div className="relative">
              <select
                value={selectedAnimal}
                onChange={(e) => setSelectedAnimal(e.target.value)}
                className="w-full appearance-none rounded-xl border border-zinc-700 bg-[#161A23] px-4 py-3 pr-10 text-white outline-none transition-all focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 md:w-1/2"
              >
                {Object.entries(ANIMAL_GUIDES).map(([key, data]) => (
                  <option key={key} value={key}>{data.title}</option>
                ))}
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-zinc-400 md:w-1/2 md:justify-end">
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
              </div>
            </div>
          </div>
        </div>

        {/* Скроллируемый контент */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 scroll-smooth">
          <div className="mb-6 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200">
            <strong className="font-bold">⚠️ Безопасность:</strong> Никогда не подходите к агрессивным или подозрительно ведущим себя животным. Они могут быть больны бешенством. Для экзотических питомцев критически важен поиск профильного специалиста (экзотолога).
          </div>

          {guide && (
            <div className="grid gap-5 md:grid-cols-2">
              {guide.scenarios.map((s) => (
                <div key={s.id} className="flex flex-col rounded-2xl border border-zinc-700/50 bg-[#161A23] p-5 shadow-lg">
                  <div className="flex items-center gap-3 border-b border-zinc-800 pb-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-500/10 text-rose-300">
                      {s.icon}
                    </span>
                    <h4 className="text-lg font-bold text-white">{s.title}</h4>
                  </div>

                  <div className="mt-4 flex-1">
                    <p className="mb-2 text-xs font-bold uppercase tracking-wider text-emerald-400">Что делать</p>
                    <ul className="space-y-2">
                      {s.dos.map((step, i) => (
                        <li key={i} className="flex gap-2 text-sm text-zinc-300">
                          <svg viewBox="0 0 24 24" className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" fill="currentColor"><path d="M9 16.17 4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" /></svg>
                          <span>{step}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-4 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3">
                    <p className="mb-2 text-xs font-bold uppercase tracking-wider text-rose-400">Категорически нельзя</p>
                    <ul className="space-y-2">
                      {s.donts.map((dont, i) => (
                        <li key={i} className="flex gap-2 text-sm leading-relaxed text-rose-200">
                          <svg viewBox="0 0 24 24" className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" fill="currentColor"><path d="M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" /></svg>
                          <span>{dont}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="mt-8 flex flex-col items-center gap-4 border-t border-zinc-800 pt-6 sm:flex-row sm:justify-between">
            <button
              onClick={handleGoToCreate}
              className="btn-primary w-full py-3 text-base shadow-fox sm:w-auto"
            >
              Создать объявление
            </button>
            <a
              href="https://yandex.ru/maps/?text=ветклиника%20экзотолог%2024%20часа"
              target="_blank"
              rel="noreferrer"
              className="btn-ghost w-full py-3 text-base sm:w-auto"
            >
              Найти ветклинику с экзотологом
            </a>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}