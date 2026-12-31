import { expect, it } from "vitest";
import { LAST, SECOND, timeOf, TURN_OVER } from "./late-model";

it("sends the second text at 8 in the morning, half an hour before the appointment", () => {
  expect(timeOf(0)).toBe("8:00 pm");
  expect(timeOf(TURN_OVER)).toBe("10:00 pm");
  expect(timeOf(SECOND)).toBe("8:00 am");
  expect(timeOf(LAST)).toBe("8:30 am");
  expect(timeOf(8)).toBe("12:00 am");
});
