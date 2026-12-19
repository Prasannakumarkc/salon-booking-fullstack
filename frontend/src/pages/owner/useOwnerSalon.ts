import { useMySalon } from '../../hooks/queries'

/** The owner's salon; `missing` is true when the owner has not created one yet. */
export function useOwnerSalon() {
  const q = useMySalon()
  return { ...q, salon: q.data, missing: q.isError || (!q.isLoading && !q.data) }
}
