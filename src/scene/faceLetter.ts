// Creates 'F' to denote front-facing face
import { CanvasTexture, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from 'three';

export function createFaceLetter(text: string, size: number): Mesh {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas is not supported');

  ctx.font = 'bold 104px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 12;
  ctx.strokeStyle = '#14161b';
  ctx.strokeText(text, 64, 70);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(text, 64, 70);

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;

  const letter = new Mesh(
    new PlaneGeometry(size, size),
    new MeshBasicMaterial({
      map: texture,
      transparent: true,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  letter.name = 'face-letter';
  return letter;
}