import { Injectable } from "@angular/core";

export type ImageSide = "landscape" | "portrait" | "square";

export interface OrientationAnalysis {
  exifOrientation: number;
  dimensions: { width: number; height: number };
  side: ImageSide;
  isLandscape: boolean;
  isPortrait: boolean;
  recommendedRotation: number;
  confidence: "high" | "medium" | "low";
  source: "exif" | "dimensions" | "content" | "fallback" | "manual";
  details: string[];
}

@Injectable({ providedIn: "root" })
export class ImageOrientationService {
  private readonly orientationTag = 0x0112;

  async analyze(file: File): Promise<OrientationAnalysis> {
    const exifOrientation = await this.readExifOrientation(file);
    const dimensions = await this.getDimensions(file);

    const exifRotation = this.exifToRotation(exifOrientation);
    const details: string[] = [];
    details.push(`EXIF orientation: ${exifOrientation}`);
    details.push(`Dimensions: ${dimensions.width}x${dimensions.height}`);

    let side: ImageSide;
    let source: "exif" | "dimensions" | "content" | "fallback";
    let confidence: "high" | "medium" | "low";
    let recommendedRotation = exifRotation;

    if (exifOrientation !== 1) {
      const rotatedW = exifRotation === 90 || exifRotation === 270 ? dimensions.height : dimensions.width;
      const rotatedH = exifRotation === 90 || exifRotation === 270 ? dimensions.width : dimensions.height;
      side = this.classifyByDimensions(rotatedW, rotatedH);
      source = "exif";
      confidence = "high";
      details.push(`Source: EXIF → rotation ${exifRotation}°`);
    } else if (this.dimensionSide(dimensions.width, dimensions.height) !== "square") {
      side = this.dimensionSide(dimensions.width, dimensions.height);
      source = "dimensions";
      confidence = "medium";
      recommendedRotation = side === "portrait" ? 90 : 0;
      details.push(`Source: dimensions → rotation ${recommendedRotation}°`);

      const content = await this.detectContentRotation(file, dimensions);
      if (content.rotation !== recommendedRotation && content.rotation !== 0) {
        recommendedRotation = content.rotation;
        source = "content";
        confidence = "low";
        details.push(`Content override → rotation ${content.rotation}°`);
      }
    } else {
      const content = await this.detectContentRotation(file, dimensions);
      side = content.side;
      source = content.source;
      confidence = content.confidence;
      recommendedRotation = content.rotation;
      details.push(`Source: content → rotation ${content.rotation}°`);
    }

    return {
      exifOrientation,
      dimensions,
      side,
      isLandscape: side === "landscape",
      isPortrait: side === "portrait",
      recommendedRotation,
      confidence,
      source,
      details,
    };
  }

  async normalize(file: File): Promise<{ file: File; analysis: OrientationAnalysis }> {
    const analysis = await this.analyze(file);
    if (analysis.recommendedRotation === 0) {
      return { file, analysis };
    }
    const rotated = await this.rotateFile(file, analysis.recommendedRotation);
    return { file: rotated, analysis };
  }

  rotateBy(file: File, degrees: number): Promise<File> {
    return this.rotateFile(file, degrees);
  }

  private async readExifOrientation(file: File): Promise<number> {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => {
        resolve(this.parseExifOrientation(reader.result as ArrayBuffer));
      };
      reader.onerror = () => resolve(1);
      reader.readAsArrayBuffer(file.slice(0, 64 * 1024));
    });
  }

  private parseExifOrientation(buffer: ArrayBuffer): number {
    const view = new DataView(buffer);
    if (view.getUint8(0) !== 0xff || view.getUint8(1) !== 0xd8) {
      return 1;
    }
    const length = view.byteLength;
    let offset = 2;
    while (offset < length) {
      const marker = view.getUint16(offset, false);
      offset += 2;
      if (marker === 0xffd8) {
        continue;
      }
      if (marker === 0xffe1) {
        if (offset + 2 > length) {
          return 1;
        }
        offset += 2;
        if (offset + 6 > length) {
          return 1;
        }
        if (view.getUint32(offset, false) !== 0x45786966) {
          return 1;
        }
        offset += 6;
        const tiffStart = offset;
        const endian = view.getUint16(tiffStart, false);
        const little = endian === 0x4949;
        if (view.getUint16(tiffStart + 2, little) !== 0x002a) {
          return 1;
        }
        const ifd0Offset = view.getUint32(tiffStart + 4, little);
        const ifd0Start = tiffStart + ifd0Offset;
        if (ifd0Start + 2 > length) {
          return 1;
        }
        const numEntries = view.getUint16(ifd0Start, little);
        for (let i = 0; i < numEntries; i++) {
          const entry = ifd0Start + 2 + i * 12;
          if (entry + 12 > length) {
            break;
          }
          const tag = view.getUint16(entry, little);
          if (tag === this.orientationTag) {
            const type = view.getUint16(entry + 2, little);
            const count = view.getUint32(entry + 4, little);
            if (type !== 3) {
              return 1;
            }
            if (count === 1) {
              return view.getUint16(entry + 8, little);
            }
            const valueOffset = view.getUint32(entry + 8, little);
            if (tiffStart + valueOffset + 2 > length) {
              return 1;
            }
            return view.getUint16(tiffStart + valueOffset, little);
          }
        }
        return 1;
      }
      if (marker >= 0xffd0 && marker <= 0xffd7) {
        continue;
      }
      if (offset + 2 > length) {
        break;
      }
      const segmentLength = view.getUint16(offset, false);
      if (segmentLength < 2) {
        break;
      }
      offset += segmentLength - 2;
    }
    return 1;
  }

  private async getDimensions(file: File): Promise<{ width: number; height: number }> {
    return new Promise((resolve) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(url);
        resolve({ width: img.naturalWidth, height: img.naturalHeight });
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve({ width: 0, height: 0 });
      };
      img.src = url;
    });
  }

  private classifyByDimensions(width: number, height: number): ImageSide {
    if (width === height) {
      return "square";
    }
    return width > height ? "landscape" : "portrait";
  }

  private dimensionSide(width: number, height: number): ImageSide {
    return this.classifyByDimensions(width, height);
  }

  private exifToRotation(orientation: number): number {
    switch (orientation) {
      case 1:
        return 0;
      case 3:
        return 180;
      case 6:
        return 90;
      case 8:
        return 270;
      default:
        return 0;
    }
  }

  private async detectContentRotation(
    file: File,
    dimensions: { width: number; height: number },
  ): Promise<{
    side: ImageSide;
    rotation: number;
    source: "content" | "fallback";
    confidence: "high" | "medium" | "low";
  }> {
    return new Promise((resolve) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(url);
        try {
          const canvas = document.createElement("canvas");
          const size = 100;
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext("2d")!;
          ctx.drawImage(img, 0, 0, size, size);
          const imageData = ctx.getImageData(0, 0, size, size).data;

          const quadrant = (q: number) => {
            let sum = 0;
            let count = 0;
            const xStart = q % 2 === 0 ? 0 : size / 2;
            const xEnd = q % 2 === 0 ? size / 2 : size;
            const yStart = q < 2 ? 0 : size / 2;
            const yEnd = q < 2 ? size / 2 : size;
            for (let y = yStart; y < yEnd; y++) {
              for (let x = xStart; x < xEnd; x++) {
                const idx = (y * size + x) * 4;
                sum += (imageData[idx] + imageData[idx + 1] + imageData[idx + 2]) / 3;
                count++;
              }
            }
            return sum / count;
          };

          const top = (quadrant(0) + quadrant(1)) / 2;
          const bottom = (quadrant(2) + quadrant(3)) / 2;
          const left = (quadrant(0) + quadrant(2)) / 2;
          const right = (quadrant(1) + quadrant(3)) / 2;

          const threshold = 25;

          if (dimensions.width > dimensions.height) {
            if (bottom > top + threshold) {
              resolve({ side: "landscape", rotation: 180, source: "content", confidence: "low" });
            } else {
              resolve({ side: "landscape", rotation: 0, source: "content", confidence: "low" });
            }
          } else if (dimensions.height > dimensions.width) {
            if (right > left + threshold) {
              resolve({ side: "portrait", rotation: 270, source: "content", confidence: "low" });
            } else {
              resolve({ side: "portrait", rotation: 90, source: "content", confidence: "low" });
            }
          } else {
            if (Math.abs(top - bottom) > threshold || Math.abs(left - right) > threshold) {
              resolve({ side: "square", rotation: 0, source: "content", confidence: "low" });
            } else {
              resolve({ side: "square", rotation: 0, source: "fallback", confidence: "low" });
            }
          }
        } catch {
          resolve({ side: "square", rotation: 0, source: "fallback", confidence: "low" });
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve({ side: "square", rotation: 0, source: "fallback", confidence: "low" });
      };
      img.src = url;
    });
  }

  private rotateFile(file: File, degrees: number): Promise<File> {
    return new Promise((resolve) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(url);
        try {
          const canvas = document.createElement("canvas");
          const ctx = canvas.getContext("2d")!;
          const rad = (degrees * Math.PI) / 180;
          const sin = Math.abs(Math.sin(rad));
          const cos = Math.abs(Math.cos(rad));
          canvas.width = img.naturalWidth * cos + img.naturalHeight * sin;
          canvas.height = img.naturalWidth * sin + img.naturalHeight * cos;
          ctx.translate(canvas.width / 2, canvas.height / 2);
          ctx.rotate(rad);
          ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
          canvas.toBlob(
            (blob) => {
              if (!blob) {
                resolve(file);
                return;
              }
              resolve(
                new File([blob], file.name, { type: file.type, lastModified: Date.now() }),
              );
            },
            file.type,
            0.92,
          );
        } catch {
          resolve(file);
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve(file);
      };
      img.src = url;
    });
  }
}
