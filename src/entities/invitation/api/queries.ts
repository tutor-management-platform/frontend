import { queryOptions, useQuery } from '@tanstack/react-query'
import {
  getInvitationPreview,
  getInvitations,
  isNotFoundError,
  queryKeys,
  skipErrorToast,
} from '@/shared/api'
import type { Invitation } from '../model/types'
import { invitationDelivery, toInvitation, toInvitationPreview } from '../model/mapper'

// Every pending invitation, page after page: a tutor must be able to invite again or
// revoke any of them, and there are rarely many.
export function pendingInvitationsQueryOptions() {
  return queryOptions({
    queryKey: queryKeys.invitations.pending,
    queryFn: async () => {
      const invitations: Invitation[] = []
      for (let page = 0; ; page += 1) {
        const {
          data: { data },
        } = await getInvitations({
          query: { page, size: 100, status: 'PENDING' },
          throwOnError: true,
          ...skipErrorToast,
        })
        invitations.push(...(data.content ?? []).map(toInvitation))
        if (page + 1 >= (data.totalPages ?? 0)) return invitations
      }
    },
    // The email goes out after the API answers 202; poll until every row
    // knows whether it was delivered.
    refetchInterval: (query) =>
      query.state.data?.some((invitation) => invitationDelivery(invitation) === 'sending')
        ? 2000
        : false,
  })
}

export function usePendingInvitations() {
  return useQuery(pendingInvitationsQueryOptions())
}

// Public: the visitor may have no session at all, and an unknown token is a
// state of the page, not an error to retry or toast.
export function invitationPreviewQueryOptions(token: string) {
  return queryOptions({
    queryKey: queryKeys.invitations.preview(token),
    queryFn: async () => {
      const {
        data: { data },
      } = await getInvitationPreview({
        path: { token },
        throwOnError: true,
        ...skipErrorToast,
      })
      return toInvitationPreview(data)
    },
    retry: (count, error) => !isNotFoundError(error) && count < 2,
  })
}

export function useInvitationPreview(token: string) {
  return useQuery(invitationPreviewQueryOptions(token))
}
