import { describe, expect, it } from "vitest";
import { allowedByRobots } from "../../../scripts/fetch-source";

describe("allowedByRobots", () => {
  it("allows everything when there are no rules", () => {
    expect(allowedByRobots("", "/about")).toBe(true);
    expect(allowedByRobots("User-agent: *\nDisallow:", "/about")).toBe(true);
  });
  it("blocks a disallowed path and leaves others alone", () => {
    const r = "User-agent: *\nDisallow: /private";
    expect(allowedByRobots(r, "/private/x")).toBe(false);
    expect(allowedByRobots(r, "/public")).toBe(true);
  });
  it("lets the longest rule win", () => {
    const r = "User-agent: *\nDisallow: /\nAllow: /about";
    expect(allowedByRobots(r, "/about")).toBe(true);
    expect(allowedByRobots(r, "/join")).toBe(false);
  });
  it("prefers our own group over the wildcard group", () => {
    const r = "User-agent: *\nAllow: /\n\nUser-agent: club-directory-research\nDisallow: /";
    expect(allowedByRobots(r, "/")).toBe(false);
  });
  it("ignores groups for other bots", () => {
    expect(allowedByRobots("User-agent: SomeBot\nDisallow: /", "/")).toBe(true);
  });
  it("supports wildcards and end anchors", () => {
    const r = "User-agent: *\nDisallow: /*.pdf$";
    expect(allowedByRobots(r, "/a/file.pdf")).toBe(false);
    expect(allowedByRobots(r, "/a/file.pdf?x=1")).toBe(true);
  });
});
