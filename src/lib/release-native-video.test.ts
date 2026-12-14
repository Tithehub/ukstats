import { expect, it, vi } from "vitest";
import { releaseNativeVideo } from "./release-native-video";

it("pauses native playback and resets the source in order during teardown", () => {
  const calls: string[] = [];
  const video = {
    pause: vi.fn(() => calls.push("pause")),
    removeAttribute: vi.fn((name: string) => calls.push(`remove:${name}`)),
    load: vi.fn(() => calls.push("load")),
  };
  releaseNativeVideo(video);
  expect(calls).toEqual(["pause", "remove:src", "load"]);
  expect(video.pause).toHaveBeenCalledOnce();
  expect(video.removeAttribute).toHaveBeenCalledWith("src");
  expect(video.load).toHaveBeenCalledOnce();
});
