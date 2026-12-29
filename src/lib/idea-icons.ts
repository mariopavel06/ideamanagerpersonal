import { supabase } from "./supabase";

export const ICON_BUCKET = "icons";
export const ICON_ACCEPT = "image/png,image/jpeg,image/webp";

const ALLOWED_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);
const MAX_INPUT_BYTES = 10 * 1024 * 1024; // 10 MB before client-side resize
const TARGET_ICON_SIZE = 256;

export function getIdeaIconUrl(
  iconPath: string | null | undefined
): string | null {
  if (!iconPath) return null;

  const baseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!baseUrl) return null;

  const encodedPath = iconPath
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");

  return `${baseUrl}/storage/v1/object/public/${ICON_BUCKET}/${encodedPath}`;
}

export function validateIconFile(file: File): string | null {
  if (!ALLOWED_TYPES.has(file.type)) {
    return "Please choose a PNG, JPEG, or WebP image.";
  }

  if (file.size > MAX_INPUT_BYTES) {
    return "Image is too large (max 10 MB before compression).";
  }

  return null;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not read image file."));
    img.src = src;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: string,
  quality?: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), type, quality);
  });
}

export async function resizeIconFile(
  file: File,
  targetSize = TARGET_ICON_SIZE
): Promise<{ blob: Blob; contentType: string; ext: string }> {
  const validationError = validateIconFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const objectUrl = URL.createObjectURL(file);

  try {
    const img = await loadImage(objectUrl);

    const canvas = document.createElement("canvas");
    canvas.width = targetSize;
    canvas.height = targetSize;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Could not initialize image canvas.");
    }

    // Center-crop to a clean square before scaling to targetSize x targetSize
    const minSide = Math.min(img.naturalWidth, img.naturalHeight);
    const sx = Math.floor((img.naturalWidth - minSide) / 2);
    const sy = Math.floor((img.naturalHeight - minSide) / 2);

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, targetSize, targetSize);

    const webpBlob = await canvasToBlob(canvas, "image/webp", 0.88);
    if (webpBlob && webpBlob.type === "image/webp") {
      return { blob: webpBlob, contentType: "image/webp", ext: "webp" };
    }

    const pngBlob = await canvasToBlob(canvas, "image/png");
    if (pngBlob) {
      return { blob: pngBlob, contentType: "image/png", ext: "png" };
    }

    throw new Error("Failed to compress icon image.");
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function removeIdeaIconObject(
  iconPath: string | null | undefined
): Promise<void> {
  if (!iconPath) return;

  const { error } = await supabase.storage.from(ICON_BUCKET).remove([iconPath]);
  if (error) {
    console.error("Error removing icon from storage:", error.message);
  }
}

export async function uploadIdeaIcon(
  ideaId: string,
  file: File,
  previousIconPath?: string | null
): Promise<string> {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new Error("You must be signed in to upload an icon.");
  }

  const { blob, contentType, ext } = await resizeIconFile(file);
  const newPath = `${user.id}/${ideaId}/${Date.now()}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from(ICON_BUCKET)
    .upload(newPath, blob, {
      contentType,
      cacheControl: "31536000",
      upsert: false,
    });

  if (uploadError) {
    throw new Error(uploadError.message);
  }

  const { error: dbError } = await supabase
    .from("ideas")
    .update({ icon_path: newPath })
    .eq("id", ideaId);

  if (dbError) {
    // Roll back uploaded file so no orphan object remains in storage
    await removeIdeaIconObject(newPath);
    throw new Error(dbError.message);
  }

  if (previousIconPath && previousIconPath !== newPath) {
    await removeIdeaIconObject(previousIconPath);
  }

  return newPath;
}

export async function deleteIdeaIcon(
  ideaId: string,
  currentIconPath: string | null
): Promise<void> {
  const { error: dbError } = await supabase
    .from("ideas")
    .update({ icon_path: null })
    .eq("id", ideaId);

  if (dbError) {
    throw new Error(dbError.message);
  }

  if (currentIconPath) {
    await removeIdeaIconObject(currentIconPath);
  }
}
