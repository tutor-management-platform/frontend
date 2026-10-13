export type DataState = 'pending' | 'error' | 'empty' | 'success'

export function dataState(status: 'pending' | 'error' | 'success', isEmpty = false): DataState {
  return status === 'success' && isEmpty ? 'empty' : status
}
