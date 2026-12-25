/**
 * Decides what happens when a client tries to move their own appointment.
 *
 * @param {object} input
 * @param {string} input.now  ISO 8601 with offset, e.g. "2026-11-17T14:00:00-05:00"
 * @param {object} input.appointment
 * @param {string} input.appointment.start          ISO 8601 with offset
 * @param {string} input.appointment.officeTimeZone e.g. "America/New_York"
 * @param {"booked"|"cancelled"} input.appointment.status
 * @param {number} input.appointment.clientMoves    times the client has moved it already
 * @param {number} input.appointment.officeMoves    times the office has moved it
 * @param {string|null} input.appointment.seriesId  set when it's part of a recurring series
 * @param {object} input.request
 * @param {string} input.request.newStart           ISO 8601 with offset
 * @param {"one"|"series"} input.request.scope      this appointment, or the whole series
 *
 * @returns {{ result: "allow"|"needs_approval"|"deny", reason: string }}
 *   allow          the appointment moves now
 *   needs_approval a request goes to the office; nothing changes until they approve
 *   deny           nothing changes and no request is sent
 */
export function canReschedule(/* { now, appointment, request } */) {
  throw new Error("canReschedule is not built yet");
}
