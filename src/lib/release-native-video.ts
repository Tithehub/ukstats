/** Stop a native media stream and release its current network and decoder resources. */
export function releaseNativeVideo(
  video: Pick<HTMLMediaElement, "pause" | "removeAttribute" | "load">,
) {
  video.pause();
  video.removeAttribute("src");
  video.load();
}
