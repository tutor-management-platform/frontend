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
    auth: {
      google: {
        divider: 'Або продовжте через',
        button: 'Продовжити з Google',
      },
      callback: {
        loading: 'Виконуємо вхід…',
        failed: 'Не вдалося увійти через Google. Спробуйте ще раз.',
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
    workspaces: {
      filter: {
        label: 'Фільтр просторів за статусом',
        ALL: 'Усі',
        ACTIVE: 'Активні',
        ARCHIVED: 'Архівні',
      },
      status: {
        ACTIVE: 'Активний',
        ARCHIVED: 'В архіві',
      },
      card: {
        noDescription: 'Опису поки немає',
      },
      empty: {
        title: 'Просторів поки немає',
        description: 'Створіть перший простір, щоб зібрати уроки, учнів і ціни в одному місці.',
      },
      error: {
        title: 'Не вдалося завантажити простори.',
        retry: 'Спробувати ще раз',
      },
      detail: {
        back: 'До просторів',
        price: {
          label: 'Ціна уроку',
          empty: 'Типову ціну не задано',
        },
        meta: {
          label: 'Деталі',
          created: 'Створено',
          updated: 'Оновлено',
        },
        notFound: {
          title: 'Простір не знайдено',
          description: 'Можливо, його видалили, або посилання хибне.',
        },
      },
      edit: {
        trigger: 'Редагувати',
        title: 'Редагувати простір',
        description: 'Змініть назву, опис або типову ціну уроку.',
        submit: 'Зберегти зміни',
        success: 'Простір оновлено',
      },
      archive: {
        trigger: 'Архівувати',
        confirmTitle: 'Архівувати цей простір?',
        confirmDescription:
          '«{{name}}» буде приховано з активного списку. Ви зможете активувати його знову будь-коли.',
        confirm: 'Архівувати простір',
        cancel: 'Скасувати',
        success: 'Простір заархівовано',
      },
      activate: {
        trigger: 'Активувати',
        success: 'Простір активовано',
      },
      create: {
        trigger: 'Новий простір',
        title: 'Створити простір',
        description: 'Простір об’єднує один предмет або клас: учнів, розклад і ціни.',
        fields: {
          name: 'Назва',
          namePlaceholder: 'Математика · 9 клас',
          description: 'Опис',
          descriptionPlaceholder: 'Про що цей простір?',
          lessonPrice: 'Ціна уроку',
          currency: 'Валюта',
        },
        submit: 'Створити простір',
        cancel: 'Скасувати',
        success: 'Простір створено',
        errors: {
          nameRequired: 'Назва обов’язкова.',
          nameMax: 'Назва має бути не довшою за 255 символів.',
          descriptionMax: 'Опис має бути не довшим за 2000 символів.',
          priceInvalid: 'Ціна має бути додатним числом.',
        },
      },
    },
    students: {
      add: {
        trigger: 'Додати учня',
        title: 'Додати нового учня',
        description: 'Введіть email учня, щоб додати його до вашого списку.',
        fields: {
          email: 'Email учня',
          emailPlaceholder: 'student@example.com',
        },
        submit: 'Додати',
        cancel: 'Скасувати',
        success: 'Учня успішно додано',
      },
      detail: {
        back: 'До учнів',
        price: {
          label: 'Індивідуальна ціна',
          empty: 'Типова для простору',
        },
        notes: {
          label: 'Нотатки',
          empty: 'Нотаток поки немає',
        },
        meta: {
          label: 'Деталі',
          added: 'Додано',
          updated: 'Оновлено',
        },
        notFound: {
          title: 'Учня не знайдено',
          description: 'Можливо, його було видалено, або посилання хибне.',
        },
      },
    },
  }, 
}
