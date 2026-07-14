import type { en } from './en'

// Typed against `en` so a missing key fails to compile.
export const uk: typeof en = {
  translation: {
    common: {
      appName: 'Lumen',
      tagline: 'Платформа для репетиторів',
    },
    user: {
      role: {
        TUTOR: 'Репетитор',
        STUDENT: 'Учень',
      },
    },
    workspace: {
      sidebar: {
        groupLabel: 'Головне',
        nav: {
          overview: 'Огляд',
          workspaces: 'Простори',
          students: 'Учні',
          homeworks: 'Домашні завдання',
          schedule: 'Розклад',
          finances: 'Фінанси',
        },
        userMenu: {
          open: 'Відкрити меню користувача',
          profile: 'Профіль',
          settings: 'Налаштування',
          logout: 'Вийти',
        },
        resize: 'Змінити ширину бічної панелі',
        soon: 'Скоро',
      },
      welcome: {
        title: 'Вітаємо в Lumen',
        description:
          'Ваш робочий простір готовий. Оберіть розділ у бічній панелі — незабаром тут з’являться уроки, учні та оплати.',
        coming: 'Незабаром',
      },
      stub: {
        description: 'Розділ у розробці — з’явиться в одному з наступних оновлень.',
      },
    },
  },
}
