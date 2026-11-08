import type { en } from './en'

// Typed against `en` so a missing key fails to compile.
export const pl: typeof en = {
  translation: {
    common: {
      appName: 'Lumen',
      tagline: 'Platforma dla korepetytorów',
      cancel: 'Anuluj',
      retry: 'Spróbuj ponownie',
      language: 'Język',
    },
    user: {
      role: {
        TUTOR: 'Korepetytor',
        STUDENT: 'Uczeń',
      },
    },
    auth: {
      google: {
        divider: 'Lub kontynuuj przez',
        button: 'Kontynuuj z Google',
      },
      callback: {
        loading: 'Logowanie…',
        failed: 'Nie udało się zalogować przez Google. Spróbuj ponownie.',
      },
    },
    workspace: {
      sidebar: {
        groupLabel: 'Główne',
        nav: {
          overview: 'Przegląd',
          workspaces: 'Przestrzenie',
          students: 'Uczniowie',
          homeworks: 'Zadania domowe',
          schedule: 'Harmonogram',
          materials: 'Materiały',
          finances: 'Finanse',
        },
        userMenu: {
          open: 'Otwórz menu użytkownika',
          profile: 'Profil',
          settings: 'Ustawienia',
          logout: 'Wyloguj się',
        },
        resize: 'Zmień szerokość panelu bocznego',
        soon: 'Wkrótce',
      },
      welcome: {
        title: 'Witaj w Lumen',
        description:
          'Twoja przestrzeń jest gotowa. Wybierz sekcję w panelu bocznym — wkrótce pojawią się tu lekcje, uczniowie i płatności.',
        coming: 'Wkrótce',
      },
      stub: {
        description: 'Ta sekcja jest w przygotowaniu — pojawi się w jednej z kolejnych aktualizacji.',
      },
    },
    workspaces: {
      filter: {
        label: 'Filtruj przestrzenie według statusu',
        ALL: 'Wszystkie',
        ACTIVE: 'Aktywne',
        ARCHIVED: 'Zarchiwizowane',
      },
      status: {
        ACTIVE: 'Aktywna',
        ARCHIVED: 'Zarchiwizowana',
      },
      card: {
        noDescription: 'Brak opisu',
      },
      empty: {
        title: 'Nie masz jeszcze przestrzeni',
        description:
          'Utwórz pierwszą przestrzeń, aby mieć lekcje, uczniów i ceny w jednym miejscu.',
      },
      error: {
        title: 'Nie udało się wczytać przestrzeni.',
        retry: 'Spróbuj ponownie',
      },
      detail: {
        back: 'Wróć do przestrzeni',
        tabs: {
          overview: 'Przegląd',
          members: 'Uczniowie',
          materials: 'Materiały',
          homework: 'Zadania domowe',
        },
        price: {
          label: 'Cena lekcji',
          empty: 'Brak domyślnej ceny',
        },
        meta: {
          label: 'Szczegóły',
          created: 'Utworzono',
          updated: 'Zaktualizowano',
        },
        notFound: {
          title: 'Nie znaleziono przestrzeni',
          description: 'Mogła zostać usunięta albo link jest nieprawidłowy.',
        },
      },
      edit: {
        trigger: 'Edytuj',
        title: 'Edytuj przestrzeń',
        description: 'Zmień nazwę, opis lub domyślną cenę lekcji.',
        submit: 'Zapisz zmiany',
        success: 'Przestrzeń zaktualizowana',
      },
      archive: {
        trigger: 'Archiwizuj',
        confirmTitle: 'Zarchiwizować tę przestrzeń?',
        confirmDescription:
          '„{{name}}” zniknie z listy aktywnych. W każdej chwili możesz ją znowu aktywować.',
        confirm: 'Archiwizuj przestrzeń',
        cancel: 'Anuluj',
        success: 'Przestrzeń zarchiwizowana',
      },
      activate: {
        trigger: 'Aktywuj',
        success: 'Przestrzeń aktywowana',
      },
      create: {
        trigger: 'Nowa przestrzeń',
        title: 'Utwórz przestrzeń',
        description:
          'Przestrzeń skupia jeden przedmiot lub klasę: jej uczniów, harmonogram i ceny.',
        fields: {
          name: 'Nazwa',
          namePlaceholder: 'Matematyka · klasa 9',
          description: 'Opis',
          descriptionPlaceholder: 'Czego dotyczy ta przestrzeń?',
          lessonPrice: 'Cena lekcji',
          currency: 'Waluta',
        },
        submit: 'Utwórz przestrzeń',
        cancel: 'Anuluj',
        success: 'Przestrzeń utworzona',
        errors: {
          nameRequired: 'Nazwa jest wymagana.',
          nameMax: 'Nazwa może mieć najwyżej 255 znaków.',
          descriptionMax: 'Opis może mieć najwyżej 2000 znaków.',
          priceInvalid: 'Cena musi być liczbą dodatnią.',
        },
      },
    },
    workspaceMembers: {
      count_one: '{{count}} uczeń',
      count_few: '{{count}} uczniowie',
      count_many: '{{count}} uczniów',
      count_other: '{{count}} ucznia',
      added: 'Dodano {{date}}',
      empty: {
        title: 'Brak uczniów',
        description: 'Dodaj uczniów ze swojej listy, aby widzieli tę przestrzeń i jej lekcje.',
      },
      error: {
        title: 'Nie udało się wczytać uczniów',
        description: 'Sprawdź połączenie i spróbuj ponownie.',
      },
      add: {
        trigger: 'Dodaj ucznia',
        title: 'Dodaj uczniów',
        description: 'Wybierz uczniów ze swojej listy albo dodaj ucznia po e-mailu.',
        search: 'Szukaj po imieniu lub e-mailu',
        roster: 'Twoi uczniowie',
        rosterEmpty: 'Twoja lista uczniów jest pusta. Dodaj ucznia po e-mailu poniżej.',
        rosterError: 'Nie udało się wczytać listy uczniów',
        noMatch: 'Nikt z Twojej listy nie pasuje do „{{query}}”.',
        submit: 'Dodaj',
        addName: 'Dodaj: {{name}}',
        inWorkspace: 'Dodano',
        or: 'lub',
        byEmail: 'Dodaj po e-mailu',
        emailPlaceholder: 'uczen@example.com',
        emailHint: 'Uczeń musi mieć konto w Lumen.',
        done: 'Gotowe',
        success: '{{name}} dodany do przestrzeni',
        errors: {
          invalidEmail: 'Wpisz poprawny e-mail.',
          notFound: 'Żadne konto Lumen nie używa tego e-maila. Uczeń musi się najpierw zarejestrować.',
          notStudent: 'To konto należy do korepetytora, a nie do ucznia.',
          self: 'Nie możesz dodać siebie jako ucznia.',
          onRoster: 'Ten uczeń jest już na Twojej liście, ale zarchiwizowany. Najpierw przywróć go na stronie Uczniowie.',
          duplicate: 'Ten uczeń jest już w przestrzeni.',
          failed: 'Nie udało się dodać ucznia. Spróbuj ponownie.',
        },
      },
      remove: {
        trigger: 'Usuń: {{name}}',
        title: 'Usunąć {{name}} z tej przestrzeni?',
        description: '{{name}} straci dostęp do tej przestrzeni, jej lekcji, materiałów i zadań.',
        submit: 'Usuń',
        success: '{{name}} usunięty z przestrzeni',
      },
    },
    workspaceMaterials: {
      count_one: '{{count}} przypięty materiał',
      count_few: '{{count}} przypięte materiały',
      count_many: '{{count}} przypiętych materiałów',
      count_other: '{{count}} przypiętego materiału',
      empty: {
        title: 'Brak materiałów w tej przestrzeni',
        description:
          'Przypnij materiał z biblioteki, aby ta przestrzeń miała wszystko, czego potrzebują lekcje.',
      },
      error: {
        title: 'Nie udało się wczytać materiałów przestrzeni.',
        description: 'Lista może być nieaktualna. Spróbuj ponownie za chwilę.',
      },
      actions: {
        menu: 'Akcje dla {{title}}',
      },
      attach: {
        trigger: 'Przypnij materiał',
        title: 'Przypnij materiał',
        description:
          'Wybierz materiał z biblioteki. Zostaje w bibliotece i możesz go dodać także do innych przestrzeni.',
        submit: 'Przypnij',
        attached: 'Przypięty',
        done: 'Gotowe',
        success: 'Przypięto „{{title}}”',
        duplicate: 'Ten materiał jest już przypięty do tej przestrzeni.',
        failed: 'Nie udało się przypiąć materiału.',
      },
      detach: {
        trigger: 'Usuń z przestrzeni',
        success: 'Usunięto „{{title}}” z przestrzeni',
        failed: 'Nie udało się usunąć materiału.',
      },
    },
    homeworks: {
      header: {
        title: 'Zadania domowe',
        count_one: '{{count}} zadanie',
        count_few: '{{count}} zadania',
        count_many: '{{count}} zadań',
        count_other: '{{count}} zadania',
      },
      filter: {
        label: 'Filtruj zadania według statusu',
        all: 'Wszystkie',
      },
      status: {
        TODO: 'Do zrobienia',
        IN_PROGRESS: 'W trakcie',
        COMPLETED: 'Ukończone',
      },
      table: {
        title: 'Tytuł',
        status: 'Status',
        dueDate: 'Termin',
        created: 'Utworzono',
        actions: 'Akcje',
        noDueDate: 'Bez terminu',
      },
      create: {
        trigger: 'Zadaj zadanie',
        title: 'Zadaj zadanie domowe',
        description: 'Nadaj mu tytuł, wybierz przestrzeń i ustaw termin.',
        submit: 'Zadaj',
        success: 'Zadano: {{title}}',
        failed: 'Nie udało się zadać zadania. Spróbuj ponownie.',
        fields: {
          workspace: 'Przestrzeń',
          workspacePlaceholder: 'Wybierz przestrzeń',
          title: 'Tytuł',
          titlePlaceholder: 'np. Ćwiczenia z gramatyki',
          description: 'Opis',
          descriptionHint: 'Opcjonalnie — co uczeń ma zrobić.',
          status: 'Status',
          dueDate: 'Termin',
        },
        errors: {
          titleRequired: 'Nadaj zadaniu tytuł',
          workspaceRequired: 'Wybierz przestrzeń',
        },
      },
      edit: {
        trigger: 'Edytuj {{title}}',
        title: 'Edytuj zadanie',
        description: 'Zmień nazwę {{title}}, przesuń termin albo zmień status.',
        submit: 'Zapisz zmiany',
        success: 'Zadanie zaktualizowane',
        failed: 'Nie udało się zapisać zmian. Spróbuj ponownie.',
        errors: {
          titleRequired: 'Nadaj zadaniu tytuł',
        },
      },
      delete: {
        trigger: 'Usuń {{title}}',
        title: 'Usuń zadanie',
        description: '{{title}} zostanie usunięte na zawsze.',
        submit: 'Usuń',
        success: 'Zadanie usunięte',
        failed: 'Nie udało się usunąć zadania. Spróbuj ponownie.',
      },
      details: {
        back: 'Wstecz',
        due: 'Termin: {{date}}',
        description: 'Opis',
        noDescription: 'Brak opisu.',
        created: 'Utworzono',
        updated: 'Zaktualizowano',
      },
      attachments: {
        title: 'Załączniki',
        add: 'Dodaj',
        empty: 'Brak załączników. Dodaj plik, link albo materiał z biblioteki.',
        fromLibrary: 'Z twojej biblioteki',
        openLink: 'Otwórz {{name}}',
        menu: {
          upload: 'Prześlij plik',
          link: 'Dodaj link',
          library: 'Z biblioteki',
        },
        error: {
          title: 'Nie udało się wczytać załączników',
          description: 'Żądanie nie powiodło się. Sprawdź połączenie i spróbuj ponownie.',
        },
        upload: {
          title: 'Prześlij plik',
          description:
            'Plik zostaje w tym zadaniu. Zaznacz pole, aby zachować kopię także w bibliotece.',
          file: 'Plik',
          dropzone: 'Upuść plik tutaj albo wybierz go z komputera.',
          choose: 'Wybierz plik',
          clear: 'Usuń wybrany plik',
          saveToLibrary: 'Zapisz w bibliotece',
          saveToLibraryHint: 'Użyjesz go w innych zadaniach i przestrzeniach.',
          progress: 'Przesyłanie, {{percent}}%',
          submit: 'Prześlij',
          success: 'Dołączono {{name}}',
          savedToLibrary: '{{name}} zapisano w bibliotece i dołączono',
          failed: 'Nie udało się przesłać pliku. Spróbuj ponownie.',
        },
        link: {
          title: 'Dodaj link',
          description: 'Strona, film albo dokument, który uczeń otworzy w przeglądarce.',
          url: 'Link',
          name: 'Podpis',
          nameHint: 'Opcjonalnie. Bez niego pokażemy nazwę strony.',
          submit: 'Dodaj link',
          success: 'Link dodany',
          failed: 'Nie udało się dodać linku. Spróbuj ponownie.',
          errors: {
            urlRequired: 'Wklej link',
            urlInvalid: 'Podaj pełny adres zaczynający się od http:// lub https://',
          },
        },
        library: {
          title: 'Dołącz z biblioteki',
          description: 'Materiał zostaje w bibliotece, a zadanie tylko do niego odsyła.',
          attach: 'Dołącz',
          attached: 'Dołączony',
          attachLabel: 'Dołącz {{title}}',
          attachedLabel: '{{title}} jest dołączony',
          done: 'Gotowe',
          success: 'Dołączono {{name}}',
          duplicate: 'Ten materiał jest już dołączony do tego zadania.',
          failed: 'Nie udało się dołączyć materiału. Spróbuj ponownie.',
        },
        download: {
          trigger: 'Pobierz {{name}}',
          failed: 'Nie udało się pobrać pliku. Spróbuj ponownie.',
        },
        remove: {
          trigger: 'Usuń {{name}}',
          title: 'Usuń załącznik',
          file: '{{name}} zostanie usunięty na zawsze.',
          link: 'Link {{name}} zostanie usunięty z tego zadania.',
          fromLibrary: '{{name}} zniknie z tego zadania, ale zostanie w twojej bibliotece.',
          submit: 'Usuń',
          success: 'Załącznik usunięty',
          failed: 'Nie udało się usunąć załącznika. Spróbuj ponownie.',
        },
      },
      empty: {
        tutor: {
          title: 'Brak zadań domowych',
          description: 'Zadaj zadanie, a pojawi się tutaj dla twoich uczniów.',
        },
        student: {
          title: 'Na razie nic do zrobienia',
          description: 'Korepetytor nie zadał jeszcze żadnego zadania.',
        },
      },
      error: {
        title: 'Nie udało się wczytać zadań',
        description: 'Żądanie nie powiodło się. Sprawdź połączenie i spróbuj ponownie.',
      },
      pagination: {
        position: 'Strona {{page}} z {{total}}',
        previous: 'Poprzednia',
        next: 'Następna',
      },
    },
    materials: {
      picker: {
        empty: {
          title: 'Twoja biblioteka jest pusta',
          description: 'Najpierw prześlij materiał na stronie Materiały, a potem dołącz go tutaj.',
        },
      },
      header: {
        title: 'Materiały',
        count_one: '{{count}} plik',
        count_few: '{{count}} pliki',
        count_many: '{{count}} plików',
        count_other: '{{count}} pliku',
      },
      fields: {
        title: 'Tytuł',
        description: 'Opis',
        descriptionHint: 'Opcjonalnie — do czego służy ten plik.',
        category: 'Kategoria',
        categoryNone: 'Bez kategorii',
      },
      card: {
        noDescription: 'Brak opisu',
      },
      category: {
        trigger: 'Kategoria',
        change: 'Zmień kategorię {{title}}',
        none: 'Bez kategorii',
        set: 'Ustaw kategorię',
        moved: 'Przeniesiono do {{name}}',
        cleared: 'Kategoria usunięta',
        empty: 'Brak kategorii',
      },
      filter: {
        label: 'Filtruj materiały według kategorii',
        all: 'Wszystkie',
      },
      categories: {
        trigger: 'Kategorie',
        title: 'Kategorie',
        description: 'Grupuj materiały, aby łatwo je potem znaleźć.',
        empty: 'Brak kategorii. Dodaj pierwszą poniżej.',
        add: 'Dodaj kategorię',
        save: 'Zapisz',
        cancel: 'Anuluj',
        fields: {
          name: 'Nazwa kategorii',
          newName: 'Nowa kategoria',
        },
        color: 'Kolor',
        colorNew: 'Kolor nowej kategorii',
        colorFor: 'Kolor kategorii {{name}}',
        colors: {
          SLATE: 'Grafitowy',
          RED: 'Czerwony',
          AMBER: 'Bursztynowy',
          GREEN: 'Zielony',
          TEAL: 'Morski',
          BLUE: 'Niebieski',
          VIOLET: 'Fioletowy',
          PINK: 'Różowy',
        },
        actions: {
          rename: 'Zmień nazwę {{name}}',
          delete: 'Usuń {{name}}',
        },
        create: {
          success: 'Dodano {{name}}',
        },
        rename: {
          success: 'Zmieniono nazwę kategorii',
        },
        delete: {
          confirm: 'Usunąć {{name}}? Materiały zachowają pliki, ale stracą tę kategorię.',
          submit: 'Usuń',
          success: 'Kategoria usunięta',
        },
        errors: {
          nameRequired: 'Nadaj kategorii nazwę',
        },
      },
      view: {
        label: 'Wybierz układ materiałów',
        grid: 'Widok kart',
        list: 'Widok listy',
      },
      actions: {
        menu: 'Akcje dla {{title}}',
        open: 'Otwórz',
        download: 'Pobierz',
        edit: 'Edytuj',
        delete: 'Usuń',
      },
      upload: {
        trigger: 'Prześlij plik',
        title: 'Prześlij materiał',
        description: 'Wybierz plik, nadaj mu nazwę, a trafi do twojej biblioteki.',
        dropzone: 'Upuść plik tutaj',
        submit: 'Prześlij',
        uploading: 'Przesyłanie {{percent}}%',
        success: 'Przesłano {{title}}',
        failed: 'Nie udało się przesłać pliku. Sprawdź połączenie i spróbuj ponownie.',
        fields: {
          file: 'Plik',
          choose: 'Wybierz plik',
          clear: 'Usuń wybrany plik',
        },
        errors: {
          titleRequired: 'Nadaj materiałowi tytuł',
        },
      },
      edit: {
        title: 'Edytuj materiał',
        description: 'Zmień nazwę {{fileName}} albo jego opis.',
        submit: 'Zapisz zmiany',
        success: 'Materiał zaktualizowany',
        failed: 'Nie udało się zapisać zmian. Spróbuj ponownie.',
        errors: {
          titleRequired: 'Nadaj materiałowi tytuł',
        },
      },
      delete: {
        title: 'Usuń materiał',
        description: '{{title}} i jego plik zostaną usunięte na zawsze.',
        submit: 'Usuń',
        success: 'Materiał usunięty',
        failed: 'Nie udało się usunąć materiału. Spróbuj ponownie.',
      },
      open: {
        blocked:
          'Przeglądarka zablokowała nową kartę. Zezwól na wyskakujące okna dla tej strony, aby otwierać pliki.',
        failed: 'Nie udało się otworzyć pliku. Pobierz go zamiast tego.',
      },
      download: {
        failed: 'Nie udało się utworzyć linku do pobrania. Spróbuj ponownie.',
      },
      empty: {
        title: 'Brak materiałów',
        description: 'Prześlij karty pracy, prezentacje lub nagrania, aby udostępnić je uczniom.',
      },
      error: {
        title: 'Nie udało się wczytać materiałów',
        description: 'Żądanie nie powiodło się. Sprawdź połączenie i spróbuj ponownie.',
      },
      pagination: {
        position: 'Strona {{page}} z {{total}}',
        previous: 'Poprzednia',
        next: 'Następna',
      },
    },
    schedule: {
      header: {
        today: 'Dziś',
        previous: 'Poprzedni okres',
        next: 'Następny okres',
      },
      view: {
        day: 'Dzień',
        week: 'Tydzień',
        month: 'Miesiąc',
      },
      filters: {
        workspace: 'Przestrzeń',
        allWorkspaces: 'Wszystkie przestrzenie',
      },
      grid: {
        more: '+{{count}} więcej',
        allDay: 'Lekcje',
        noTitle: 'Lekcja',
        nowLine: 'Bieżąca godzina',
      },
      empty: {
        title: 'Brak lekcji w tym okresie',
        cta: 'Dodaj lekcję',
      },
      error: {
        title: 'Nie udało się wczytać lekcji',
        retry: 'Ponów',
      },
      details: {
        loading: 'Wczytywanie lekcji',
        notSet: 'Nie ustawiono',
        fields: {
          workspace: 'Przestrzeń',
          time: 'Godzina',
          status: 'Status',
          price: 'Cena',
          meetingUrl: 'Link do spotkania',
          description: 'Opis',
        },
        status: {
          SCHEDULED: 'Zaplanowana',
        },
        notFound: {
          title: 'Nie znaleziono lekcji',
          description: 'Mogła zostać usunięta.',
          back: 'Wróć do kalendarza',
        },
        error: {
          title: 'Nie udało się wczytać lekcji',
          description: 'Sprawdź połączenie i spróbuj ponownie.',
        },
      },
      create: {
        trigger: 'Dodaj lekcję',
        title: 'Nowa lekcja',
        description: 'Godzinę podajesz w swojej strefie czasowej ({{timezone}}).',
        fields: {
          date: 'Data',
          time: 'Godzina rozpoczęcia',
          duration: 'Czas trwania',
          durationOption: '{{count}} min',
          workspace: 'Przestrzeń',
          noWorkspace: 'Bez przestrzeni',
          title: 'Tytuł',
          titlePlaceholder: 'Czas przeszły',
          description: 'Opis',
          descriptionPlaceholder: 'Czego dotyczy ta lekcja?',
          meetingUrl: 'Link do spotkania',
          meetingUrlPlaceholder: 'https://meet.example.com/…',
          price: 'Cena',
          currency: 'Waluta',
        },
        priceFromWorkspace: 'Cena zostanie wzięta z przestrzeni: {{price}}',
        submit: 'Utwórz lekcję',
        cancel: 'Anuluj',
        success: 'Lekcja utworzona',
        meet: {
          needsAccess: 'Włącz Google Meet w Ustawienia → Integracje i spróbuj ponownie.',
          failed: 'Google Meet nie utworzył linku. Spróbuj ponownie.',
          tooMany: 'Za dużo nowych linków z rzędu. Spróbuj później.',
        },
        errors: {
          dateRequired: 'Wybierz datę.',
          timeRequired: 'Wybierz godzinę rozpoczęcia.',
          titleMax: 'Tytuł może mieć najwyżej 255 znaków.',
          meetingUrlInvalid: 'Podaj prawidłowy link.',
          priceInvalid: 'Cena musi być liczbą dodatnią.',
          priceNeedsCurrency: 'Cenę i walutę podaje się razem.',
          nonexistentTime: 'Ta godzina nie istnieje w tym dniu (zegary przesuwają się do przodu).',
        },
      },
      quick: {
        titlePlaceholder: 'Tytuł lekcji',
        untitled: 'Nowa lekcja',
        moreOptions: 'Więcej opcji',
        fewerOptions: 'Mniej opcji',
        create: 'Utwórz',
        minutes: 'min',
        durations: 'Długość lekcji',
        save: 'Zapisz',
        details: 'Otwórz szczegóły',
      },
      meeting: {
        googleMeet: 'Google Meet',
        generate: 'Wygeneruj spotkanie',
        pasteOrGenerate: 'Wklej link albo wygeneruj spotkanie',
        remove: 'Usuń link',
        connect: 'Połącz',
        creating: 'Tworzymy Google Meet…',
        copy: 'Kopiuj link',
        copied: 'Skopiowano link',
        copyFailed: 'Nie udało się skopiować linku.',
        saved: 'Link do spotkania zapisany',
      },
      edit: {
        trigger: 'Edytuj',
        title: 'Edytuj lekcję',
        submit: 'Zapisz zmiany',
        success: 'Lekcja zaktualizowana',
      },
      delete: {
        trigger: 'Usuń',
        title: 'Usunąć tę lekcję?',
        description:
          '„{{title}}” z dnia {{date}} zniknie z twojego kalendarza. Tej operacji nie można cofnąć.',
        submit: 'Usuń lekcję',
        success: 'Lekcja usunięta',
      },
    },
    integrations: {
      providers: {
        GOOGLE: { name: 'Google' },
      },
      permissions: {
        MEET: {
          title: 'Google Meet',
          description: 'Twórz link do Meet dla każdej nowej lekcji, która go nie ma.',
        },
      },
      status: {
        connected: 'Połączono',
        notConnected: 'Nie połączono',
      },
    },
    settings: {
      header: {
        title: 'Ustawienia',
        description: 'Wybierz, jak Lumen ma dla ciebie działać.',
      },
      tabs: {
        integrations: 'Integracje',
      },
      empty: {
        title: 'Na razie nie ma nic do ustawienia',
        description: 'Tutaj pojawią się ustawienia twojego konta.',
      },
      integrations: {
        description:
          'Połącz konta, z których Lumen może korzystać w twoim imieniu. Każde uprawnienie włączasz osobno.',
        permissions: 'Uprawnienia',
        allowAll: 'Zezwól na wszystko',
        connect: 'Połącz {{name}}',
        turnedOff: 'Wyłączono {{name}}',
        error: {
          title: 'Nie udało się wczytać integracji',
          description: 'Sprawdź połączenie i spróbuj ponownie.',
        },
        empty: {
          title: 'Brak dostępnych integracji',
          description: 'Integracje pojawią się tutaj, gdy tylko Lumen zacznie je obsługiwać.',
        },
        result: {
          connected: 'Zaktualizowano dostęp do {{name}}',
          cancelled: 'Nic się nie zmieniło: zgoda została anulowana.',
          oauth_failed: 'Nie udało się połączyć konta. Spróbuj ponownie.',
          account_conflict:
            'To konto jest już powiązane z innym użytkownikiem Lumen albo wcześniej powiązano inne konto.',
        },
      },
    },
    students: {
      add: {
        trigger: 'Dodaj ucznia',
        title: 'Dodaj nowego ucznia',
        description: 'Podaj adres e-mail ucznia, aby dodać go do swojej listy.',
        fields: {
          email: 'E-mail ucznia',
          emailPlaceholder: 'uczen@example.com',
        },
        submit: 'Dodaj ucznia',
        cancel: 'Anuluj',
        success: 'Uczeń został dodany',
      },
      detail: {
        back: 'Wróć do uczniów',
        price: {
          label: 'Indywidualna cena lekcji',
          empty: 'Domyślna cena przestrzeni',
        },
        notes: {
          label: 'Notatki',
          empty: 'Brak notatek',
        },
        meta: {
          label: 'Szczegóły',
          added: 'Dodano',
          updated: 'Zaktualizowano',
        },
        notFound: {
          title: 'Nie znaleziono ucznia',
          description: 'Uczeń mógł zostać usunięty albo link jest nieprawidłowy.',
        },
      },
    },
  },
}
