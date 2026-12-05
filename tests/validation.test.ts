import { describe, it, expect } from "vitest";
import { adminUpdateInput, fieldErrors, settingsInput, submissionInput } from "@/lib/validation";
const ok = { name: "Asha M", email: "asha@example.com", category: "career", subject: "CV review", message: "Please review my CV for me." };
describe("validation", () => {
  it("accepts valid submissions and trims", () => expect(submissionInput.parse({ ...ok, name: "  Asha M " }).name).toBe("Asha M"));
  it("reports per-field errors", () => {
    const r = submissionInput.safeParse({ name: "A", email: "x", category: "nope", subject: "hi", message: "short" });
    expect(r.success).toBe(false);
    if (!r.success) expect(Object.keys(fieldErrors(r.error)).sort()).toEqual(["category", "email", "message", "name", "subject"]);
  });
  it("rejects empty admin patch and bad status", () => {
    expect(adminUpdateInput.safeParse({}).success).toBe(false);
    expect(adminUpdateInput.safeParse({ status: "bogus" }).success).toBe(false);
    expect(adminUpdateInput.safeParse({ status: "resolved" }).success).toBe(true);
  });
  it("requires a site title", () => expect(settingsInput.safeParse({ siteTitle: " ", welcomeMessage: "", acceptingSubmissions: true, aiEnabled: true }).success).toBe(false));
});
