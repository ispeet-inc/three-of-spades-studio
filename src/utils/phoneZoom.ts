// The game board uses fixed sizes and overlaps on a page smaller than this
const BOARD_WIDTH = 780;
const BOARD_HEIGHT = 680;

// The page width that gives the board enough room, or null if it already has it
export const zoomedOutWidth = (
  width: number,
  height: number
): number | null => {
  const zoomOut = Math.max(BOARD_WIDTH / width, BOARD_HEIGHT / height);
  return zoomOut > 1 ? Math.ceil(width * zoomOut) : null;
};

// Zooms the page out on phones, and again each time the phone is turned
export const fitPageToPhone = () => {
  const meta = document.querySelector<HTMLMetaElement>("meta[name=viewport]");
  if (!meta || !window.matchMedia("(pointer: coarse)").matches) return;

  const page = document.documentElement;
  const normalContent = meta.content;
  const isUpright = () => page.clientHeight >= page.clientWidth;

  // Only right while the page has its normal size
  const fit = () => {
    const { clientWidth, clientHeight } = page;
    const width = zoomedOutWidth(clientWidth, clientHeight);
    if (!width) return;
    const scale = (clientWidth / width).toFixed(4);
    meta.content = `width=${width}, initial-scale=${scale}, minimum-scale=${scale}`;
  };

  let wasUpright = isUpright();
  let isMeasuring = false;
  fit();

  window.addEventListener("resize", () => {
    if (isUpright() !== wasUpright) {
      wasUpright = isUpright();
      if (meta.content !== normalContent) {
        // Back to the normal size first. That resizes the page once more
        isMeasuring = true;
        meta.content = normalContent;
        return;
      }
      fit();
    } else if (isMeasuring) {
      isMeasuring = false;
      fit();
    }
    // Other size changes, such as the browser's toolbar hiding, are ignored
  });
};
