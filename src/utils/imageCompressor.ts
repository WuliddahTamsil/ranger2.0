import { Platform } from "react-native";

export interface CompressedImageResult {
  uri: string;
  base64?: string;
  mimeType: string;
  fileSizeApprox?: number;
}

/**
 * Resizes and compresses an image on the client side (especially on Web,
 * where ImagePicker does not downscale camera/gallery files).
 * Ensures the image payload stays lightweight (< 500KB - 1MB) preventing HTTP 413 Payload Too Large.
 */
export async function compressImageIfNeeded(
  uri: string,
  base64Data?: string,
  mimeType = "image/jpeg",
  maxDimension = 1280,
  quality = 0.78
): Promise<CompressedImageResult> {
  // If not on web or if window/document is unavailable, return original
  if (Platform.OS !== "web" || typeof window === "undefined" || typeof document === "undefined") {
    return {
      uri,
      base64: base64Data,
      mimeType,
    };
  }

  return new Promise((resolve) => {
    try {
      const src = base64Data
        ? (base64Data.startsWith("data:") ? base64Data : `data:${mimeType};base64,${base64Data}`)
        : uri;

      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        try {
          let { naturalWidth: width, naturalHeight: height } = img;
          if (!width || !height) {
            width = img.width;
            height = img.height;
          }

          if (!width || !height) {
            return resolve({ uri, base64: base64Data, mimeType });
          }

          // Scale down if larger than maxDimension
          if (width > maxDimension || height > maxDimension) {
            if (width > height) {
              height = Math.round((height * maxDimension) / width);
              width = maxDimension;
            } else {
              width = Math.round((width * maxDimension) / height);
              height = maxDimension;
            }
          }

          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            return resolve({ uri, base64: base64Data, mimeType });
          }

          // Fill white background for transparent images converted to JPEG
          ctx.fillStyle = "#FFFFFF";
          ctx.fillRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);

          const targetMime = "image/jpeg";
          const compressedDataUrl = canvas.toDataURL(targetMime, quality);
          const rawBase64 = compressedDataUrl.replace(/^data:image\/[a-zA-Z0-9.+_-]+;base64,/, "");
          const approxBytes = Math.round((rawBase64.length * 3) / 4);

          resolve({
            uri: compressedDataUrl,
            base64: rawBase64,
            mimeType: targetMime,
            fileSizeApprox: approxBytes,
          });
        } catch (e) {
          console.warn("Canvas compression error, using original:", e);
          resolve({ uri, base64: base64Data, mimeType });
        }
      };

      img.onerror = (e) => {
        console.warn("Image load error during compression, using original:", e);
        resolve({ uri, base64: base64Data, mimeType });
      };

      img.src = src;
    } catch (err) {
      console.warn("compressImageIfNeeded exception:", err);
      resolve({ uri, base64: base64Data, mimeType });
    }
  });
}
