import { describe, expect, it } from "vitest";
import { deviceOf } from "../src/ui/install/device";
import { micHelp, micProblem } from "../src/ui/piano/mic-help";

const MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit";
const SAFARI = `${MAC}/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15`;
const CHROME = `${MAC}/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36`;
const FIREFOX = "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:146.0) Gecko/20100101 Firefox/146.0";
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1";
const help = (userAgent: string, asApp = false, maxTouchPoints = 0) => micHelp(deviceOf({ userAgent, maxTouchPoints }), userAgent, asApp);

describe("why the microphone can't be used", () => {
  const no = (message: string) => new DOMException(message, "NotAllowedError");
  it("tells a question that was closed from a website that is blocked", () => {
    expect(micProblem(no("Permission dismissed"), "prompt")).toBe("dismissed");
    expect(micProblem(no("Permission denied"), "denied")).toBe("blocked");
    expect(micProblem(no("Permission denied"))).toBe("blocked"); // the browser doesn't say, so show how
  });
  it("knows the computer's own switch, a missing microphone and one in use", () => {
    expect(micProblem(no("Permission denied by system"), "prompt")).toBe("system");
    expect(micProblem(new DOMException("", "NotFoundError"))).toBe("missing");
    expect(micProblem(new DOMException("", "NotReadableError"))).toBe("busy");
  });
});

describe("how to allow the microphone", () => {
  it("gives the steps for this browser", () => {
    expect(help(SAFARI).steps[0]).toContain("choose Safari, then Settings");
    expect(help(CHROME).steps[0]).toContain("left of the web address");
    expect(help(FIREFOX).steps[1]).toContain("Blocked");
    expect(help(IPHONE).steps[1]).toContain("Website Settings");
    expect(help(IPHONE.replace("Version/26.0", "CriOS/143.0")).steps[0]).toContain("Settings app");
  });
  it("mentions the computer's own switch only on that kind of computer", () => {
    expect(help(CHROME).system).toContain("Mac");
    expect(help(FIREFOX).system).toContain("Windows");
    expect(help(IPHONE).system).toBeUndefined();
  });
  it("doesn't mention a web address in the installed app, which shows none", () => {
    for (const ua of [SAFARI, CHROME, IPHONE, "Mozilla/5.0 (Linux; Android 16) Chrome/143.0.0.0 Mobile Safari/537.36"]) expect(help(ua, true).steps.join()).not.toContain("web address");
  });
});
