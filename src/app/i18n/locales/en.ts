// Fallback locale — must always be complete (DESIGN.md §5.3).
export const en = {
  translation: {
    common: {
      appName: 'Lumen',
      tagline: 'Tutor management platform',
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
      create: {
        trigger: 'Add lesson',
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
