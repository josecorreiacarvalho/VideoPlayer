export function redirectSystemPath({
  path,
}: {
  path: string;
  initial: boolean;
}) {
  try {
    if (
      path.startsWith("content://") ||
      path.startsWith("file://") ||
      path.startsWith("videoplayer:///media/") ||
      path.startsWith("/media/")
    ) {
      return "/";
    }

    return path;
  } catch {
    return "/";
  }
}