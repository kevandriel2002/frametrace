import { Line, Mesh, Sprite, Texture, type Material, type Object3D } from 'three';

// Clean up GPU memory by disposing
function disposeMaterial(material: Material | Material[]): void {
  const materials = Array.isArray(material) ? material : [material];
  for (const m of materials) {
    if ('map' in m && m.map instanceof Texture) m.map.dispose();
    m.dispose();
  }
}

export function disposeObject(root: Object3D): void {
  root.traverse((object) => {
    if (object instanceof Mesh || object instanceof Line || object instanceof Sprite) {
      if (!(object instanceof Sprite)) object.geometry.dispose();
      disposeMaterial(object.material);
    }
  });
}