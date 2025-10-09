export const normalizeOrigin = (url: string) => {
  // Remove trailing slashes from base without regex
  if (!url) return url;
  let end = url.length;
  while (end > 0 && url[end - 1] === '/') {
    end--;
  }

  return url.slice(0, end);
};
