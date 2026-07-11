// Central query-key factory. Every useQuery / invalidateQueries / setQueryData
// references queryKeys.* — never inline arrays like ['session'].
export const queryKeys = {
  session: ['session'] as const,
  // future: user detail, workspaces, students...
} as const
