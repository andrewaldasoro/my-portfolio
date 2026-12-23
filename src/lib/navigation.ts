/** Resolves typed input against the current path, like a shell's `cd`. */
export function resolvePath(current: string, input: string): string {
  const typed = input.trim().toLowerCase();
  const segments = typed.startsWith("/")
    ? []
    : current.split("/").filter(Boolean);

  for (const part of typed.split("/")) {
    if (part === "" || part === ".") continue;
    if (part === "..") segments.pop();
    else segments.push(encodeURIComponent(part));
  }

  return segments.length === 0 ? "/" : `/${segments.join("/")}/`;
}

/** Completes the last typed segment. Returns "" when there is nothing to add. */
export function suggest(
  current: string,
  input: string,
  paths: readonly string[],
): string {
  const cut = input.lastIndexOf("/") + 1;
  const typed = input.slice(cut).toLowerCase();
  if (typed === "" || typed === "." || typed === "..") return "";

  const parent = resolvePath(current, input.slice(0, cut) || ".");
  for (const path of paths) {
    if (!path.startsWith(parent)) continue;
    const name = path.slice(parent.length).split("/")[0] ?? "";
    if (name !== typed && name.startsWith(typed))
      return input + name.slice(typed.length);
  }
  return "";
}
