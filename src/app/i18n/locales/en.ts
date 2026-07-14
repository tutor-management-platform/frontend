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
  },
}
