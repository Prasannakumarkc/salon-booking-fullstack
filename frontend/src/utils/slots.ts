import dayjs from 'dayjs'
import type { BookingSlot } from '../types/api'

export interface Slot {
  start: dayjs.Dayjs
  end: dayjs.Dayjs
  available: boolean
}

/**
 * Builds candidate start times every `step` minutes inside opening hours.
 * A slot is unavailable when it overlaps a booked slot, ends after closing,
 * or starts in the past — mirroring BookingServiceImpl.isTimeSlotAvailable.
 */
export function buildSlots(
  date: string,
  openTime: string,
  closeTime: string,
  durationMin: number,
  booked: BookingSlot[],
  step = 15,
): Slot[] {
  const open = dayjs(`${date}T${openTime}`)
  const close = dayjs(`${date}T${closeTime}`)
  const now = dayjs()
  const taken = booked.map((b) => ({ s: dayjs(b.startTime), e: dayjs(b.endTime) }))
  const out: Slot[] = []
  const dur = Math.max(durationMin, step)
  for (let start = open; start.add(dur, 'minute').valueOf() <= close.valueOf(); start = start.add(step, 'minute')) {
    const end = start.add(dur, 'minute')
    const overlaps = taken.some(
      (t) => (start.isBefore(t.e) && end.isAfter(t.s)) || start.isSame(t.s) || end.isSame(t.e),
    )
    out.push({ start, end, available: !overlaps && start.isAfter(now) })
  }
  return out
}

export const toLocalDateTime = (d: dayjs.Dayjs) => d.format('YYYY-MM-DDTHH:mm:ss')
