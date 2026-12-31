// Shared with two other teams. Everything written here can be read by Support, by engineers
// and by the outside company that stores the log for us.
export const lines = [];

export function log(message, details) {
  lines.push(details === undefined ? message : `${message} ${JSON.stringify(details)}`);
}
