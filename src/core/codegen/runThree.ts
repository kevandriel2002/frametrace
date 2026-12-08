// Helper to run generated code (used only by tests)
import * as THREE from 'three';

type Build = (three: typeof THREE) => THREE.Matrix4;

export function runThreeCode(lines: string[]): THREE.Matrix4 {
  const build = new Function('THREE', `${lines.join('\n')}\nreturn m;`) as Build;
  return build(THREE);
}