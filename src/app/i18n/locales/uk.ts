import type { en } from './en'

// Typed against `en` so a missing key fails to compile.
export const uk: typeof en = {
  translation: {
    common: {
      appName: 'Lumen',
      tagline: 'Платформа для репетиторів',
      cancel: 'Скасувати',
      retry: 'Спробувати ще',
      language: 'Мова',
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
          materials: 'Матеріали',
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
        tabs: {
          overview: 'Огляд',
          materials: 'Матеріали',
          homework: 'Домашні завдання',
        },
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
    workspaceMaterials: {
      count_one: '{{count}} матеріал прикріплено',
      count_few: '{{count}} матеріали прикріплено',
      count_many: '{{count}} матеріалів прикріплено',
      count_other: '{{count}} матеріалів прикріплено',
      empty: {
        title: 'У цьому воркспейсі немає матеріалів',
        description:
          'Прикріпіть матеріал із бібліотеки, щоб усе потрібне для занять було під рукою.',
      },
      error: {
        title: 'Не вдалося завантажити матеріали воркспейсу.',
        description: 'Список може бути застарілим. Спробуйте ще раз за мить.',
      },
      actions: {
        menu: 'Дії для {{title}}',
      },
      attach: {
        trigger: 'Прикріпити матеріал',
        title: 'Прикріпити матеріал',
        description:
          'Виберіть матеріал із бібліотеки. Він залишиться в бібліотеці й може бути в інших воркспейсах.',
        submit: 'Прикріпити',
        attached: 'Прикріплено',
        done: 'Готово',
        success: '«{{title}}» прикріплено',
        duplicate: 'Цей матеріал уже прикріплений до воркспейсу.',
        failed: 'Не вдалося прикріпити матеріал.',
      },
      detach: {
        trigger: 'Відкріпити від воркспейсу',
        success: '«{{title}}» відкріплено від воркспейсу',
        failed: 'Не вдалося відкріпити матеріал.',
      },
    },
    homeworks: {
      header: {
        title: 'Домашні завдання',
        count_one: '{{count}} завдання',
        count_few: '{{count}} завдання',
        count_many: '{{count}} завдань',
        count_other: '{{count}} завдань',
      },
      filter: {
        label: 'Відфільтрувати завдання за статусом',
        all: 'Усі',
      },
      status: {
        TODO: 'До виконання',
        IN_PROGRESS: 'У роботі',
        COMPLETED: 'Виконано',
      },
      table: {
        title: 'Назва',
        status: 'Статус',
        dueDate: 'Дедлайн',
        created: 'Створено',
        actions: 'Дії',
        noDueDate: 'Без дедлайну',
      },
      create: {
        trigger: 'Задати завдання',
        title: 'Задати завдання',
        description: 'Дайте назву, виберіть простір і вкажіть дедлайн.',
        submit: 'Задати',
        success: '{{title}} задано',
        failed: 'Не вдалося задати завдання. Спробуйте ще.',
        fields: {
          workspace: 'Простір',
          workspacePlaceholder: 'Виберіть простір',
          title: 'Назва',
          titlePlaceholder: 'напр. Вправи з граматики',
          description: 'Опис',
          descriptionHint: 'Необов’язково — що саме треба зробити.',
          status: 'Статус',
          dueDate: 'Дедлайн',
        },
        errors: {
          titleRequired: 'Додайте назву завдання',
          workspaceRequired: 'Виберіть простір',
        },
      },
      edit: {
        trigger: 'Змінити {{title}}',
        title: 'Змінити завдання',
        description: 'Перейменуйте {{title}}, зсуньте дедлайн або змініть статус.',
        submit: 'Зберегти зміни',
        success: 'Завдання оновлено',
        failed: 'Не вдалося зберегти зміни. Спробуйте ще.',
        errors: {
          titleRequired: 'Додайте назву завдання',
        },
      },
      delete: {
        trigger: 'Видалити {{title}}',
        title: 'Видалити завдання',
        description: '{{title}} буде видалено назавжди.',
        submit: 'Видалити',
        success: 'Завдання видалено',
        failed: 'Не вдалося видалити завдання. Спробуйте ще.',
      },
      details: {
        back: 'Назад',
        due: 'Дедлайн {{date}}',
        description: 'Опис',
        noDescription: 'Опису поки немає.',
        created: 'Створено',
        updated: 'Оновлено',
      },
      attachments: {
        title: 'Вкладення',
        add: 'Додати',
        empty: 'Вкладень поки немає. Додайте файл, посилання або матеріал з бібліотеки.',
        fromLibrary: 'З вашої бібліотеки',
        openLink: 'Відкрити {{name}}',
        menu: {
          upload: 'Завантажити файл',
          link: 'Додати посилання',
          library: 'З бібліотеки',
        },
        error: {
          title: 'Вкладення не завантажились',
          description: 'Запит не вдався. Перевірте з’єднання та спробуйте ще раз.',
        },
        upload: {
          title: 'Завантажити файл',
          description: 'Файл залишиться в цьому завданні. Позначте прапорець, щоб зберегти копію й у бібліотеці.',
          file: 'Файл',
          dropzone: 'Перетягніть файл сюди або виберіть його на комп’ютері.',
          choose: 'Вибрати файл',
          clear: 'Прибрати вибраний файл',
          saveToLibrary: 'Зберегти в бібліотеку',
          saveToLibraryHint: 'Щоб використати його в інших завданнях і просторах.',
          progress: 'Завантаження, {{percent}}%',
          submit: 'Завантажити',
          success: '{{name}} прикріплено',
          savedToLibrary: '{{name}} збережено в бібліотеку й прикріплено',
          failed: 'Не вдалося завантажити файл. Спробуйте ще раз.',
        },
        link: {
          title: 'Додати посилання',
          description: 'Сторінка, відео чи документ, який учень відкриє в браузері.',
          url: 'Посилання',
          name: 'Підпис',
          nameHint: 'Необов’язково. Без нього показується назва сайту.',
          submit: 'Додати посилання',
          success: 'Посилання додано',
          failed: 'Не вдалося додати посилання. Спробуйте ще раз.',
          errors: {
            urlRequired: 'Вставте посилання',
            urlInvalid: 'Вкажіть повну адресу, що починається з http:// або https://',
          },
        },
        library: {
          title: 'Прикріпити з бібліотеки',
          description: 'Матеріал залишається в бібліотеці, завдання лише посилається на нього.',
          attach: 'Прикріпити',
          attached: 'Прикріплено',
          attachLabel: 'Прикріпити {{title}}',
          attachedLabel: '{{title}} прикріплено',
          done: 'Готово',
          success: '{{name}} прикріплено',
          duplicate: 'Цей матеріал уже прикріплено до завдання.',
          failed: 'Не вдалося прикріпити матеріал. Спробуйте ще раз.',
        },
        download: {
          trigger: 'Завантажити {{name}}',
          failed: 'Не вдалося завантажити файл. Спробуйте ще раз.',
        },
        remove: {
          trigger: 'Прибрати {{name}}',
          title: 'Прибрати вкладення',
          file: '{{name}} буде видалено назавжди.',
          link: 'Посилання {{name}} буде прибрано з цього завдання.',
          fromLibrary: '{{name}} зникне з цього завдання, але залишиться у вашій бібліотеці.',
          submit: 'Прибрати',
          success: 'Вкладення прибрано',
          failed: 'Не вдалося прибрати вкладення. Спробуйте ще раз.',
        },
      },
      empty: {
        tutor: {
          title: 'Завдань ще немає',
          description: 'Задайте завдання — і воно зʼявиться тут для ваших учнів.',
        },
        student: {
          title: 'Поки що нічого робити',
          description: 'Репетитор ще не задав жодного завдання.',
        },
      },
      error: {
        title: 'Завдання не завантажилися',
        description: 'Запит не вдався. Перевірте зʼєднання та спробуйте ще.',
      },
      pagination: {
        position: 'Сторінка {{page}} з {{total}}',
        previous: 'Назад',
        next: 'Далі',
      },
    },
    materials: {
      picker: {
        empty: {
          title: 'Бібліотека порожня',
          description: 'Спочатку завантажте матеріал на сторінці «Матеріали», потім прикріпіть тут.',
        },
      },
      header: {
        title: 'Матеріали',
        count_one: '{{count}} файл',
        count_few: '{{count}} файли',
        count_many: '{{count}} файлів',
        count_other: '{{count}} файлів',
      },
      fields: {
        title: 'Назва',
        description: 'Опис',
        descriptionHint: 'Необов’язково — для чого цей файл.',
        category: 'Категорія',
        categoryNone: 'Без категорії',
      },
      card: {
        noDescription: 'Опису ще немає',
      },
      category: {
        trigger: 'Категорія',
        change: 'Змінити категорію {{title}}',
        none: 'Без категорії',
        set: 'Задати категорію',
        moved: 'Переміщено до {{name}}',
        cleared: 'Категорію знято',
        empty: 'Категорій ще немає',
      },
      filter: {
        label: 'Фільтрувати матеріали за категорією',
        all: 'Усі',
      },
      categories: {
        trigger: 'Категорії',
        title: 'Категорії',
        description: 'Групуйте матеріали, щоб їх легко було знайти згодом.',
        empty: 'Категорій ще немає. Додайте першу нижче.',
        add: 'Додати категорію',
        save: 'Зберегти',
        cancel: 'Скасувати',
        fields: {
          name: 'Назва категорії',
          newName: 'Нова категорія',
        },
        color: 'Колір',
        colorNew: 'Колір нової категорії',
        colorFor: 'Колір {{name}}',
        colors: {
          SLATE: 'Сірий',
          RED: 'Червоний',
          AMBER: 'Бурштиновий',
          GREEN: 'Зелений',
          TEAL: 'Морський',
          BLUE: 'Синій',
          VIOLET: 'Фіолетовий',
          PINK: 'Рожевий',
        },
        actions: {
          rename: 'Перейменувати {{name}}',
          delete: 'Видалити {{name}}',
        },
        create: {
          success: '{{name}} додано',
        },
        rename: {
          success: 'Категорію перейменовано',
        },
        delete: {
          confirm: 'Видалити {{name}}? Матеріали збережуть файли та втратять категорію.',
          submit: 'Видалити',
          success: 'Категорію видалено',
        },
        errors: {
          nameRequired: 'Додайте назву категорії',
        },
      },
      view: {
        label: 'Вибрати вигляд списку матеріалів',
        grid: 'Картками',
        list: 'Списком',
      },
      actions: {
        menu: 'Дії для {{title}}',
        open: 'Відкрити',
        download: 'Завантажити',
        edit: 'Змінити',
        delete: 'Видалити',
      },
      upload: {
        trigger: 'Завантажити файл',
        title: 'Завантажити матеріал',
        description: 'Виберіть файл, дайте йому назву — і він у вашій бібліотеці.',
        dropzone: 'Перетягніть файл сюди',
        submit: 'Завантажити',
        uploading: 'Завантаження {{percent}}%',
        success: '{{title}} завантажено',
        failed: 'Не вдалося завантажити файл. Перевірте зʼєднання та спробуйте ще.',
        fields: {
          file: 'Файл',
          choose: 'Вибрати файл',
          clear: 'Прибрати вибраний файл',
        },
        errors: {
          titleRequired: 'Додайте назву матеріалу',
        },
      },
      edit: {
        title: 'Змінити матеріал',
        description: 'Перейменуйте {{fileName}} або змініть опис.',
        submit: 'Зберегти зміни',
        success: 'Матеріал оновлено',
        failed: 'Не вдалося зберегти зміни. Спробуйте ще.',
        errors: {
          titleRequired: 'Додайте назву матеріалу',
        },
      },
      delete: {
        title: 'Видалити матеріал',
        description: '{{title}} і сам файл буде видалено назавжди.',
        submit: 'Видалити',
        success: 'Матеріал видалено',
        failed: 'Не вдалося видалити матеріал. Спробуйте ще.',
      },
      open: {
        blocked: 'Браузер заблокував нову вкладку. Дозвольте попап-вікна для цього сайту.',
        failed: 'Не вдалося відкрити файл. Завантажте його замість цього.',
      },
      download: {
        failed: 'Не вдалося створити посилання на завантаження. Спробуйте ще.',
      },
      empty: {
        title: 'Матеріалів ще немає',
        description: 'Завантажте конспекти, презентації або записи, щоб поділитися з учнями.',
      },
      error: {
        title: 'Матеріали не завантажилися',
        description: 'Запит не вдався. Перевірте зʼєднання та спробуйте ще.',
      },
      pagination: {
        position: 'Сторінка {{page}} з {{total}}',
        previous: 'Назад',
        next: 'Далі',
      },
    },
    schedule: {
      header: {
        today: 'Сьогодні',
        previous: 'Попередній період',
        next: 'Наступний період',
      },
      view: {
        day: 'День',
        week: 'Тиждень',
        month: 'Місяць',
      },
      filters: {
        workspace: 'Простір',
        allWorkspaces: 'Усі простори',
      },
      grid: {
        more: 'ще {{count}}',
        allDay: 'Уроки',
        noTitle: 'Урок',
        nowLine: 'Поточний час',
        cancelled: 'Скасовано',
      },
      empty: {
        title: 'У цьому періоді немає уроків',
        cta: 'Додати урок',
      },
      error: {
        title: 'Не вдалося завантажити уроки',
        retry: 'Спробувати ще раз',
      },
      details: {
        loading: 'Завантаження уроку',
        notSet: 'Не вказано',
        fields: {
          workspace: 'Воркспейс',
          time: 'Час',
          status: 'Статус',
          price: 'Ціна',
          meetingUrl: 'Посилання на зустріч',
          description: 'Опис',
        },
        status: {
          SCHEDULED: 'Заплановано',
          COMPLETED: 'Проведено',
          CANCELLED: 'Скасовано',
        },
        charge: {
          paid: 'Учні все одно платять',
          free: 'Без оплати',
        },
        notFound: {
          title: 'Урок не знайдено',
          description: 'Можливо, його було видалено.',
          back: 'Назад до календаря',
        },
        error: {
          title: 'Не вдалося завантажити урок',
          description: 'Перевірте з’єднання та спробуйте ще раз.',
        },
      },
      create: {
        trigger: 'Додати урок',
        title: 'Новий урок',
        description: 'Час вводиться у вашому часовому поясі ({{timezone}}).',
        fields: {
          date: 'Дата',
          time: 'Початок',
          duration: 'Тривалість',
          durationOption: '{{count}} хв',
          workspace: 'Простір',
          noWorkspace: 'Без простору',
          title: 'Назва',
          titlePlaceholder: 'Past simple',
          description: 'Опис',
          descriptionPlaceholder: 'Про що цей урок?',
          meetingUrl: 'Посилання на зустріч',
          meetingUrlPlaceholder: 'https://meet.example.com/…',
          price: 'Ціна',
          currency: 'Валюта',
        },
        priceFromWorkspace: 'Ціна візьметься з простору: {{price}}',
        submit: 'Створити урок',
        cancel: 'Скасувати',
        success: 'Урок створено',
        meet: {
          needsAccess: 'Увімкніть Google Meet у Налаштуваннях → Інтеграції й спробуйте ще раз.',
          failed: 'Google Meet не створив посилання. Спробуйте ще раз.',
          tooMany: 'Забагато нових посилань поспіль. Спробуйте пізніше.',
        },
        errors: {
          dateRequired: 'Оберіть дату.',
          timeRequired: 'Оберіть час початку.',
          titleMax: 'Назва має бути не довшою за 255 символів.',
          meetingUrlInvalid: 'Введіть коректне посилання.',
          priceInvalid: 'Ціна має бути додатним числом.',
          priceNeedsCurrency: 'Ціна і валюта — лише разом.',
          nonexistentTime: 'Такого часу в цю дату не існує (переведення годинника).',
        },
      },
      quick: {
        titlePlaceholder: 'Назва уроку',
        untitled: 'Новий урок',
        moreOptions: 'Більше опцій',
        fewerOptions: 'Менше опцій',
        create: 'Створити',
        minutes: 'хв',
        durations: 'Тривалість уроку',
        save: 'Зберегти',
        details: 'Відкрити деталі',
      },
      meeting: {
        googleMeet: 'Google Meet',
        generate: 'Згенерувати зустріч',
        pasteOrGenerate: 'Вставте посилання або згенеруйте зустріч',
        remove: 'Прибрати посилання',
        connect: 'Підключити',
        creating: 'Створюємо Google Meet…',
        copy: 'Копіювати посилання',
        copied: 'Посилання скопійовано',
        copyFailed: 'Не вдалося скопіювати посилання.',
        saved: 'Посилання на зустріч збережено',
      },
      edit: {
        trigger: 'Редагувати',
        title: 'Редагувати урок',
        submit: 'Зберегти зміни',
        success: 'Урок оновлено',
      },
      delete: {
        trigger: 'Видалити',
        title: 'Видалити цей урок?',
        description: '«{{title}}» ({{date}}) буде видалено з календаря. Цю дію не можна скасувати.',
        submit: 'Видалити урок',
        success: 'Урок видалено',
      },
      status: {
        complete: 'Позначити проведеним',
        completed: 'Урок позначено проведеним',
        undoComplete: 'Скасувати позначку',
        restore: 'Відновити урок',
        restored: 'Урок повернувся до розкладу',
        menu: {
          trigger: 'Статус: {{status}}',
          SCHEDULED: { title: 'Заплановано', hint: 'Оплата, коли урок відбудеться' },
          COMPLETED: { title: 'Проведено', hint: 'Учні платять за урок' },
          CANCELLED: { title: 'Скасовано', hint: 'Оберіть, хто платить' },
          back: 'Скасувати урок',
          free: { title: 'Ніхто не платить', hint: 'Урок безкоштовний' },
          paid: { title: 'Учні все одно платять', hint: 'Оплата як зазвичай' },
        },
        cancel: {
          trigger: 'Скасувати урок',
          title: 'Скасувати цей урок?',
          description: '«{{title}}», {{date}}, залишиться в календарі з позначкою «скасовано».',
          charge: 'Учні все одно платять',
          chargeHint: 'Оплату нараховують усій групі, крім учнів, позначених відсутніми без оплати.',
          keep: 'Залишити урок',
          submit: 'Скасувати урок',
          success: 'Урок скасовано',
        },
      },
      attendance: {
        title: 'Учні',
        standalone: 'Додайте урок до простору, щоб відмічати присутність.',
        empty: 'У цьому просторі ще немає учнів.',
        present: 'Присутній',
        absent: 'Відсутній',
        toggle: 'Присутність: {{name}}',
        absence: 'Відсутність: {{name}}',
        notified: 'Попередили заздалегідь',
        pays: 'Платить попри відсутність',
        error: {
          title: 'Не вдалося завантажити учнів',
          description: 'Перевірте з’єднання та спробуйте ще раз.',
        },
      },
    },
    integrations: {
      providers: {
        GOOGLE: { name: 'Google' },
      },
      permissions: {
        MEET: {
          title: 'Google Meet',
          description: 'Створювати посилання Google Meet у формі уроку.',
        },
      },
      status: {
        connected: 'Підключено',
        notConnected: 'Не підключено',
      },
    },
    settings: {
      header: {
        title: 'Налаштування',
        description: 'Оберіть, як Lumen працює для вас.',
      },
      tabs: {
        integrations: 'Інтеграції',
      },
      empty: {
        title: 'Поки що нічого налаштовувати',
        description: 'Налаштування вашого облікового запису з’являться тут.',
      },
      integrations: {
        description:
          'Підключіть облікові записи, якими Lumen може користуватися від вашого імені. Кожен дозвіл вмикається окремо.',
        permissions: 'Дозволи',
        allowAll: 'Дозволити все',
        connect: 'Підключити {{name}}',
        turnedOff: '{{name}} вимкнено',
        error: {
          title: 'Інтеграції не завантажилися',
          description: 'Перевірте з’єднання і спробуйте ще раз.',
        },
        empty: {
          title: 'Немає доступних інтеграцій',
          description: 'Інтеграції з’являться тут, щойно Lumen їх підтримає.',
        },
        result: {
          connected: 'Доступ до {{name}} оновлено',
          cancelled: 'Нічого не змінено: згоду скасовано.',
          oauth_failed: 'Не вдалося підключити обліковий запис. Спробуйте ще раз.',
          account_conflict:
            'Цей обліковий запис уже пов’язаний з іншим користувачем Lumen, або ви раніше пов’язали інший обліковий запис.',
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
  }
}

