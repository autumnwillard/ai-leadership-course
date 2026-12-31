/** The text that a patient gets the day before an appointment. */
export function reminderText(appointment, clinic) {
  return `Hi ${appointment.patient}, you have an appointment at ${clinic.name} on ${appointment.day} at ${appointment.time}. Reply C to cancel.`;
}
