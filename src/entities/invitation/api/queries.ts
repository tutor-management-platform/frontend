import { keepPreviousData, queryOptions, useQuery } from '@tanstack/react-query'
import {
  getInvitationPreview,
  getInvitations,
  isNotFoundError,
  queryKeys,
  skipErrorToast,
} from '@/shared/api'
import { invitationDelivery, toInvitation, toInvitationPreview } from '../model/mapper'

export function invitationsQueryOptions(page: number = 0) {
  return queryOptions({
    queryKey: queryKeys.invitations.list(page),
    queryFn: async () => {
      const { data } = await getInvitations({
        query: { page, size: 20, status: 'PENDING' },
        throwOnError: true,
        ...skipErrorToast,
      })
      return {
        content: (data.content ?? []).map(toInvitation),
        totalElements: data.totalElements ?? 0,
      }
    },
    // The email goes out after the API answers 202; poll until every row
    // knows whether it was delivered.
    refetchInterval: (query) =>
      query.state.data?.content.some((invitation) => invitationDelivery(invitation) === 'sending')
        ? 2000
        : false,
  })
}

export function useInvitations(page: number = 0) {
  return useQuery({ ...invitationsQueryOptions(page), placeholderData: keepPreviousData })
}

// Public: the visitor may have no session at all, and an unknown token is a
// state of the page, not an error to retry or toast.
export function invitationPreviewQueryOptions(token: string) {
  return queryOptions({
    queryKey: queryKeys.invitations.preview(token),
    queryFn: async () => {
      const { data } = await getInvitationPreview({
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
