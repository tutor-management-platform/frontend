// Fallback locale — must always be complete (DESIGN.md §5.3).
export const en = {
  translation: {
    common: {
      appName: 'Lumen',
      tagline: 'Tutor management platform',
      cancel: 'Cancel',
      retry: 'Try again',
      language: 'Language',
    },
    user: {
      role: {
        TUTOR: 'Tutor',
        STUDENT: 'Student',
      },
    },
    auth: {
      google: {
        divider: 'Or continue with',
        button: 'Continue with Google',
      },
      callback: {
        loading: 'Signing you in…',
        failed: 'Google sign-in failed. Please try again.',
      },
    },
    workspace: {
      sidebar: {
        groupLabel: 'Main',
        nav: {
          overview: 'Overview',
          workspaces: 'Workspaces',
          students: 'Students',
          homeworks: 'Homeworks',
          schedule: 'Schedule',
          materials: 'Materials',
          finances: 'Finances',
        },
        userMenu: {
          open: 'Open user menu',
          profile: 'Profile',
          settings: 'Settings',
          logout: 'Log out',
        },
        resize: 'Resize sidebar',
        soon: 'Soon',
      },
      welcome: {
        title: 'Welcome to Lumen',
        description:
            'Your workspace is ready. Pick a section in the sidebar — lessons, students and payments will live here soon.',
        coming: 'Coming soon',
      },
      stub: {
        description: 'This section is under construction — it will arrive in an upcoming update.',
      },
    },
    workspaces: {
      filter: {
        label: 'Filter workspaces by status',
        ALL: 'All',
        ACTIVE: 'Active',
        ARCHIVED: 'Archived',
      },
      status: {
        ACTIVE: 'Active',
        ARCHIVED: 'Archived',
      },
      card: {
        noDescription: 'No description yet',
      },
      empty: {
        title: 'No workspaces yet',
        description: 'Create your first workspace to organize lessons, students and pricing in one place.',
      },
      error: {
        title: 'Could not load workspaces.',
        retry: 'Try again',
      },
      detail: {
        back: 'Back to workspaces',
        tabs: {
          overview: 'Overview',
          materials: 'Materials',
          homework: 'Homework',
        },
        price: {
          label: 'Lesson price',
          empty: 'No default price set',
        },
        meta: {
          label: 'Details',
          created: 'Created',
          updated: 'Updated',
        },
        notFound: {
          title: 'Workspace not found',
          description: 'It may have been removed, or the link is wrong.',
        },
      },
      edit: {
        trigger: 'Edit',
        title: 'Edit workspace',
        description: 'Update the name, description or default lesson price.',
        submit: 'Save changes',
        success: 'Workspace updated',
      },
      archive: {
        trigger: 'Archive',
        confirmTitle: 'Archive this workspace?',
        confirmDescription:
            '“{{name}}” will be hidden from the active list. You can activate it again at any time.',
        confirm: 'Archive workspace',
        cancel: 'Cancel',
        success: 'Workspace archived',
      },
      activate: {
        trigger: 'Activate',
        success: 'Workspace activated',
      },
      create: {
        trigger: 'New workspace',
        title: 'Create workspace',
        description: 'A workspace groups one subject or class: its students, schedule and pricing.',
        fields: {
          name: 'Name',
          namePlaceholder: 'Math · Grade 9',
          description: 'Description',
          descriptionPlaceholder: 'What is this workspace about?',
          lessonPrice: 'Lesson price',
          currency: 'Currency',
        },
        submit: 'Create workspace',
        cancel: 'Cancel',
        success: 'Workspace created',
        errors: {
          nameRequired: 'Name is required.',
          nameMax: 'Name must be 255 characters or fewer.',
          descriptionMax: 'Description must be 2000 characters or fewer.',
          priceInvalid: 'Price must be a positive number.',
        },
      },
    },
    workspaceMaterials: {
      count_one: '{{count}} material attached',
      count_few: '{{count}} materials attached',
      count_many: '{{count}} materials attached',
      count_other: '{{count}} materials attached',
      empty: {
        title: 'No materials in this workspace',
        description:
          'Attach a material from your library so this workspace has what the lessons need.',
      },
      error: {
        title: 'Could not load the workspace materials.',
        description: 'The list may be out of date. Try again in a moment.',
      },
      actions: {
        menu: 'Actions for {{title}}',
      },
      attach: {
        trigger: 'Attach material',
        title: 'Attach a material',
        description:
          'Pick a material from your library. It stays in the library and can go to other workspaces too.',
        submit: 'Attach',
        attached: 'Attached',
        done: 'Done',
        success: '“{{title}}” attached',
        duplicate: 'That material is already attached to this workspace.',
        failed: 'Could not attach the material.',
      },
      detach: {
        trigger: 'Remove from workspace',
        success: '“{{title}}” removed from the workspace',
        failed: 'Could not remove the material.',
      },
    },
    homeworks: {
      header: {
        title: 'Homework',
        count_one: '{{count}} assignment',
        count_few: '{{count}} assignments',
        count_many: '{{count}} assignments',
        count_other: '{{count}} assignments',
      },
      filter: {
        label: 'Filter homework by status',
        all: 'All',
      },
      status: {
        TODO: 'To do',
        IN_PROGRESS: 'In progress',
        COMPLETED: 'Completed',
      },
      table: {
        title: 'Title',
        status: 'Status',
        dueDate: 'Due',
        created: 'Created',
        actions: 'Actions',
        noDueDate: 'No due date',
      },
      create: {
        trigger: 'Assign homework',
        title: 'Assign homework',
        description: 'Give it a title, pick the workspace, and say when it is due.',
        submit: 'Assign',
        success: '{{title}} assigned',
        failed: 'The homework could not be assigned. Try again.',
        fields: {
          workspace: 'Workspace',
          workspacePlaceholder: 'Choose a workspace',
          title: 'Title',
          titlePlaceholder: 'e.g. Grammar exercises',
          description: 'Description',
          descriptionHint: 'Optional \u2014 what the student has to do.',
          status: 'Status',
          dueDate: 'Due date',
        },
        errors: {
          titleRequired: 'Give the homework a title',
          workspaceRequired: 'Pick a workspace',
        },
      },
      edit: {
        trigger: 'Edit {{title}}',
        title: 'Edit homework',
        description: 'Rename {{title}}, move its due date or change the status.',
        submit: 'Save changes',
        success: 'Homework updated',
        failed: 'The changes could not be saved. Try again.',
        errors: {
          titleRequired: 'Give the homework a title',
        },
      },
      delete: {
        trigger: 'Delete {{title}}',
        title: 'Delete homework',
        description: '{{title}} is removed for good.',
        submit: 'Delete',
        success: 'Homework deleted',
        failed: 'The homework could not be deleted. Try again.',
      },
      details: {
        back: 'Back',
        due: 'Due {{date}}',
        description: 'Description',
        noDescription: 'No description yet.',
        created: 'Created',
        updated: 'Updated',
      },
      attachments: {
        title: 'Attachments',
        add: 'Add',
        empty: 'No attachments yet. Add a file, a link or a material from your library.',
        fromLibrary: 'From your library',
        openLink: 'Open {{name}}',
        menu: {
          upload: 'Upload a file',
          link: 'Add a link',
          library: 'From library',
        },
        error: {
          title: 'Attachments did not load',
          description: 'The request failed. Check your connection and try again.',
        },
        upload: {
          title: 'Upload a file',
          description: 'The file stays on this homework. Tick the box to keep a copy in your library too.',
          file: 'File',
          dropzone: 'Drop a file here or choose one from your computer.',
          choose: 'Choose a file',
          clear: 'Remove the chosen file',
          saveToLibrary: 'Save to library',
          saveToLibraryHint: 'Reuse it in other homework and workspaces.',
          progress: 'Uploading, {{percent}}%',
          submit: 'Upload',
          success: '{{name}} attached',
          savedToLibrary: '{{name}} saved to your library and attached',
          failed: 'The file could not be uploaded. Try again.',
        },
        link: {
          title: 'Add a link',
          description: 'A page, a video or a document the student opens in the browser.',
          url: 'Link',
          name: 'Label',
          nameHint: 'Optional. Without it the site name is shown.',
          submit: 'Add link',
          success: 'Link added',
          failed: 'The link could not be added. Try again.',
          errors: {
            urlRequired: 'Paste a link',
            urlInvalid: 'Use a full web address that starts with http:// or https://',
          },
        },
        library: {
          title: 'Attach from library',
          description: 'The material stays in your library; the homework only points to it.',
          attach: 'Attach',
          attached: 'Attached',
          attachLabel: 'Attach {{title}}',
          attachedLabel: '{{title}} is attached',
          done: 'Done',
          success: '{{name}} attached',
          duplicate: 'That material is already attached to this homework.',
          failed: 'The material could not be attached. Try again.',
        },
        download: {
          trigger: 'Download {{name}}',
          failed: 'The file could not be downloaded. Try again.',
        },
        remove: {
          trigger: 'Remove {{name}}',
          title: 'Remove attachment',
          file: '{{name}} is deleted for good.',
          link: 'The link {{name}} is removed from this homework.',
          fromLibrary: '{{name}} leaves this homework but stays in your library.',
          submit: 'Remove',
          success: 'Attachment removed',
          failed: 'The attachment could not be removed. Try again.',
        },
      },
      empty: {
        tutor: {
          title: 'No homework yet',
          description: 'Assign a task and it shows up here for your students.',
        },
        student: {
          title: 'Nothing to do yet',
          description: 'Your tutor has not assigned any homework.',
        },
      },
      error: {
        title: 'Homework did not load',
        description: 'The request failed. Check your connection and try again.',
      },
      pagination: {
        position: 'Page {{page}} of {{total}}',
        previous: 'Previous',
        next: 'Next',
      },
    },
    materials: {
      picker: {
        empty: {
          title: 'Your library is empty',
          description: 'Upload a material on the Materials page first, then attach it here.',
        },
      },
      header: {
        title: 'Materials',
        count_one: '{{count}} file',
        count_few: '{{count}} files',
        count_many: '{{count}} files',
        count_other: '{{count}} files',
      },
      fields: {
        title: 'Title',
        description: 'Description',
        descriptionHint: 'Optional — what this file is for.',
        category: 'Category',
        categoryNone: 'No category',
      },
      card: {
        noDescription: 'No description yet',
      },
      category: {
        trigger: 'Category',
        change: 'Change the category of {{title}}',
        none: 'No category',
        set: 'Set category',
        moved: 'Moved to {{name}}',
        cleared: 'Category removed',
        empty: 'No categories yet',
      },
      filter: {
        label: 'Filter materials by category',
        all: 'All',
      },
      categories: {
        trigger: 'Categories',
        title: 'Categories',
        description: 'Group materials so they are easy to find later.',
        empty: 'No categories yet. Add the first one below.',
        add: 'Add category',
        save: 'Save',
        cancel: 'Cancel',
        fields: {
          name: 'Category name',
          newName: 'New category',
        },
        color: 'Colour',
        colorNew: 'Colour of the new category',
        colorFor: 'Colour of {{name}}',
        colors: {
          SLATE: 'Slate',
          RED: 'Red',
          AMBER: 'Amber',
          GREEN: 'Green',
          TEAL: 'Teal',
          BLUE: 'Blue',
          VIOLET: 'Violet',
          PINK: 'Pink',
        },
        actions: {
          rename: 'Rename {{name}}',
          delete: 'Delete {{name}}',
        },
        create: {
          success: '{{name}} added',
        },
        rename: {
          success: 'Category renamed',
        },
        delete: {
          confirm: 'Delete {{name}}? Its materials keep their files and lose the category.',
          submit: 'Delete',
          success: 'Category deleted',
        },
        errors: {
          nameRequired: 'Give the category a name',
        },
      },
      view: {
        label: 'Choose how materials are laid out',
        grid: 'Card view',
        list: 'List view',
      },
      actions: {
        menu: 'Actions for {{title}}',
        open: 'Open',
        download: 'Download',
        edit: 'Edit',
        delete: 'Delete',
      },
      upload: {
        trigger: 'Upload file',
        title: 'Upload material',
        description: 'Pick a file, name it, and it lands in your library.',
        dropzone: 'Drop a file here',
        submit: 'Upload',
        uploading: 'Uploading {{percent}}%',
        success: '{{title}} uploaded',
        failed: 'The file could not be uploaded. Check your connection and try again.',
        fields: {
          file: 'File',
          choose: 'Choose file',
          clear: 'Remove the selected file',
        },
        errors: {
          titleRequired: 'Give the material a title',
        },
      },
      edit: {
        title: 'Edit material',
        description: 'Rename {{fileName}} or change what it says.',
        submit: 'Save changes',
        success: 'Material updated',
        failed: 'The changes could not be saved. Try again.',
        errors: {
          titleRequired: 'Give the material a title',
        },
      },
      delete: {
        title: 'Delete material',
        description: '{{title}} and its file are removed for good.',
        submit: 'Delete',
        success: 'Material deleted',
        failed: 'The material could not be deleted. Try again.',
      },
      open: {
        blocked: 'Your browser blocked the new tab. Allow pop-ups for this site to open files.',
        failed: 'The file could not be opened. Download it instead.',
      },
      download: {
        failed: 'The download link could not be created. Try again.',
      },
      empty: {
        title: 'No materials yet',
        description: 'Upload worksheets, slides or recordings to share them with your students.',
      },
      error: {
        title: 'Materials did not load',
        description: 'The request failed. Check your connection and try again.',
      },
      pagination: {
        position: 'Page {{page}} of {{total}}',
        previous: 'Previous',
        next: 'Next',
      },
    },
    schedule: {
      header: {
        today: 'Today',
        previous: 'Previous period',
        next: 'Next period',
      },
      view: {
        day: 'Day',
        week: 'Week',
        month: 'Month',
      },
      filters: {
        workspace: 'Workspace',
        allWorkspaces: 'All workspaces',
      },
      grid: {
        more: '+{{count}} more',
        allDay: 'Lessons',
        noTitle: 'Lesson',
        nowLine: 'Current time',
      },
      empty: {
        title: 'No lessons in this period',
        cta: 'Add lesson',
      },
      error: {
        title: 'Could not load lessons',
        retry: 'Retry',
      },
      details: {
        loading: 'Loading lesson',
        notSet: 'Not set',
        fields: {
          workspace: 'Workspace',
          time: 'Time',
          status: 'Status',
          price: 'Price',
          meetingUrl: 'Meeting link',
          description: 'Description',
        },
        status: {
          SCHEDULED: 'Scheduled',
        },
        notFound: {
          title: 'Lesson not found',
          description: 'It may have been deleted.',
          back: 'Back to calendar',
        },
        error: {
          title: 'Could not load the lesson',
          description: 'Check your connection and try again.',
        },
      },
      create: {
        trigger: 'Add lesson',
        fromWorkspace: 'Schedule lesson',
        title: 'New lesson',
        description: 'Time is entered in your timezone ({{timezone}}).',
        fields: {
          date: 'Date',
          time: 'Start time',
          duration: 'Duration',
          durationOption: '{{count}} min',
          workspace: 'Workspace',
          noWorkspace: 'No workspace',
          title: 'Title',
          titlePlaceholder: 'Past simple',
          description: 'Description',
          descriptionPlaceholder: 'What is this lesson about?',
          meetingUrl: 'Meeting link',
          meetingUrlPlaceholder: 'https://meet.example.com/…',
          price: 'Price',
          currency: 'Currency',
        },
        priceFromWorkspace: 'Price will come from the workspace: {{price}}',
        submit: 'Create lesson',
        cancel: 'Cancel',
        success: 'Lesson created',
        meet: {
          needsAccess: 'Turn on Google Meet in Settings → Integrations, then try again.',
          failed: 'Google Meet did not create a link. Try again.',
          tooMany: 'Too many new links in a row. Try again later.',
        },
        errors: {
          dateRequired: 'Pick a date.',
          timeRequired: 'Pick a start time.',
          titleMax: 'Title must be 255 characters or fewer.',
          meetingUrlInvalid: 'Enter a valid link.',
          priceInvalid: 'Price must be a positive number.',
          priceNeedsCurrency: 'Price and currency go together.',
          nonexistentTime: 'This time does not exist on that date (clocks jump forward).',
        },
      },
      quick: {
        titlePlaceholder: 'Lesson title',
        untitled: 'New lesson',
        moreOptions: 'More options',
        fewerOptions: 'Fewer options',
        create: 'Create',
        minutes: 'min',
        durations: 'Lesson lengths',
        save: 'Save',
        details: 'Open details',
      },
      meeting: {
        googleMeet: 'Google Meet',
        generate: 'Generate a meeting',
        pasteOrGenerate: 'Paste a link or generate a meeting',
        remove: 'Remove link',
        connect: 'Connect',
        creating: 'Creating Google Meet…',
        copy: 'Copy link',
        copied: 'Link copied',
        copyFailed: 'Could not copy the link.',
        saved: 'Meeting link saved',
      },
      edit: {
        trigger: 'Edit',
        title: 'Edit lesson',
        submit: 'Save changes',
        success: 'Lesson updated',
      },
      delete: {
        trigger: 'Delete',
        title: 'Delete this lesson?',
        description: '“{{title}}” on {{date}} will be removed from your calendar. This cannot be undone.',
        submit: 'Delete lesson',
        success: 'Lesson deleted',
      },
    },
    integrations: {
      providers: {
        GOOGLE: { name: 'Google' },
      },
      permissions: {
        MEET: {
          title: 'Google Meet',
          description: 'Create a Google Meet link from the lesson form.',
        },
      },
      status: {
        connected: 'Connected',
        notConnected: 'Not connected',
      },
    },
    settings: {
      header: {
        title: 'Settings',
        description: 'Choose how Lumen works for you.',
      },
      tabs: {
        integrations: 'Integrations',
      },
      empty: {
        title: 'Nothing to set up yet',
        description: 'Settings for your account will appear here.',
      },
      integrations: {
        description:
          'Connect the accounts Lumen can use on your behalf. Each permission is turned on separately.',
        permissions: 'Permissions',
        allowAll: 'Allow all',
        connect: 'Connect {{name}}',
        turnedOff: '{{name}} turned off',
        error: {
          title: 'Integrations did not load',
          description: 'Check your connection and try again.',
        },
        empty: {
          title: 'No integrations available',
          description: 'Integrations will appear here once Lumen supports them.',
        },
        result: {
          connected: '{{name}} access updated',
          cancelled: 'Nothing changed: the consent was cancelled.',
          oauth_failed: 'The account could not be connected. Try again.',
          account_conflict:
            'This account is already linked to another Lumen user, or you linked a different account before.',
        },
      },
    },
    students: {
      add: {
        trigger: 'Add student',
        title: 'Add a new student',
        description: 'Enter the email address of the student to add them to your roster.',
        fields: {
          email: 'Student email',
          emailPlaceholder: 'student@example.com',
        },
        submit: 'Add student',
        cancel: 'Cancel',
        success: 'Student added successfully',
      },
      detail: {
        back: 'Back to students',
        price: {
          label: 'Custom lesson price',
          empty: 'Workspace default',
        },
        notes: {
          label: 'Notes',
          empty: 'No notes yet',
        },
        meta: {
          label: 'Details',
          added: 'Added',
          updated: 'Updated',
        },
        notFound: {
          title: 'Student not found',
          description: 'This student may have been removed, or the link is incorrect.',
        },
      },
    },
  },
}
