/**
 * @param {object} input
 * @param {string} input.now                        like "2026-11-17T14:00:00-05:00"
 * @param {object} input.appointment
 * @param {string} input.appointment.start          like "2026-11-17T14:00:00-05:00"
 * @param {string} input.appointment.officeTimeZone like "America/New_York"
 * @param {"booked"|"cancelled"} input.appointment.status
 * @param {number} input.appointment.clientMoves
 * @param {number} input.appointment.officeMoves
 * @param {string|null} input.appointment.seriesId
 * @param {object} input.request
 * @param {string} input.request.newStart           like "2026-11-17T14:00:00-05:00"
 * @param {"one"|"series"} input.request.scope
 *
 * @returns {{ result: "allow"|"needs_approval"|"deny", reason: string }}
 */
export function canReschedule(/* { now, appointment, request } */) {
  throw new Error("canReschedule is not built yet");
}
