export interface MirrorBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

export function getMirrorBox(stageWidth: number, stageHeight: number): MirrorBox {
  const isCompact = stageHeight <= 520 || stageWidth < 900;
  const width = Math.round(
    Math.min(Math.max(stageWidth * 0.24, 152), isCompact ? 216 : 276)
  );
  const height = Math.round(isCompact ? 44 : 60);
  const top = isCompact ? 10 : 16;
  const left = Math.round((stageWidth - width) * 0.5);
  return { left, top, width, height };
}
