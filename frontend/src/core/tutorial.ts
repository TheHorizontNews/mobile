import { useEffect, useRef } from "react";
type Measurable = { measureInWindow: (cb: (x: number, y: number, w: number, h: number) => void) => void };

export type Rect = { x: number; y: number; w: number; h: number };

const refs = new Map<string, React.RefObject<any>>();

/** Attach the returned ref (with collapsable={false}) to a block that the tutorial should spotlight. */
export function useTutorialTarget(id: string) {
  const ref = useRef<any>(null);
  useEffect(() => {
    refs.set(id, ref);
    return () => { if (refs.get(id) === ref) refs.delete(id); };
  }, [id]);
  return ref;
}

export function measureTarget(id: string): Promise<Rect | null> {
  const node = refs.get(id)?.current as Measurable | null;
  if (!node) return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      node.measureInWindow((x, y, w, h) => resolve(w > 0 && h > 0 ? { x, y, w, h } : null));
    } catch {
      resolve(null);
    }
  });
}

export const TUTORIAL_STEPS: { id: string; title: string; text: string; icon: string }[] = [
  { id: "welcome", title: "Добро пожаловать в Corewager", text: "Это система самодисциплины: выполняйте задачи, зарабатывайте очки и честно тратите их на отдых. Покажем главные блоки.", icon: "school" },
  { id: "menu", title: "Меню", text: "Бургер-меню открывает все разделы: квесты, календарь, магазин, инвентарь, копилку, монументы, журнал и настройки.", icon: "menu" },
  { id: "hearts", title: "Сердца", text: "У вас 3 сердца. Если в полночь счёт в минусе — теряется одно сердце за каждый такой день. Серия из 3 успешных дней возвращает сердце.", icon: "heart" },
  { id: "balance", title: "Счёт и журнал", text: "Ваши очки. Нажмите, чтобы открыть журнал всех действий — там можно отменить или вернуть последнее действие.", icon: "journal" },
  { id: "xp", title: "Уровень и опыт", text: "Каждая задача даёт XP. За новый уровень вы получаете случайный подарок из вашего магазина наград.", icon: "star" },
  { id: "dates", title: "Дни и календарь", text: "Лента дней: сегодня, прошлые дни с результатами и будущие с запланированными задачами. День закрывается автоматически в 00:00 по вашему часовому поясу.", icon: "calendar" },
  { id: "newTask", title: "Новая задача", text: "Создайте задачу на каждый день или на конкретную дату: сложность, обязательность, шаги, иконка и цвет.", icon: "plus" },
  { id: "firstTask", title: "Карточка задачи", text: "«Старт» — выполнить сразу или с таймером. «2 мин» — короткая разведка без обязательств. Карандаш — редактировать. Удерживайте карточку, чтобы переставить её.", icon: "sword" },
  { id: "review", title: "Отчёт о качестве", text: "После выполнения вы честно оцениваете результат: 100% — все очки, частично — половина, не сделано — без начисления. И пишете комментарий.", icon: "comment" },
  { id: "penalties", title: "Штрафы", text: "Штрафы всегда ниже задач. Отмечайте срывы честно — их стоимость вы задаёте сами в редакторе штрафа.", icon: "alert" },
  { id: "tabs", title: "Нижние вкладки", text: "Квесты, Лавка (магазин и инвентарь), Цели (копилка и монументы) и Система (темы, будильник, резервная копия). Удачи!", icon: "trophy" },
];
