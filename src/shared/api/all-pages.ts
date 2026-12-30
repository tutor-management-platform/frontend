interface PagedAnswer<T> {
  data: { data: { content: T[]; totalPages: number } }
}

// Every item of a paged endpoint, page after page. The backend cuts a `size`
// above 100 to 100.
export async function fetchAllPages<T>(
  fetchPage: (paging: { page: number; size: number }) => Promise<PagedAnswer<T>>,
): Promise<T[]> {
  const items: T[] = []
  for (let page = 0; ; page += 1) {
    const {
      data: { data },
    } = await fetchPage({ page, size: 100 })
    items.push(...data.content)
    if (page + 1 >= data.totalPages) return items
  }
}
