// Moves camera smoothly
import { Vector3 } from 'three';

export class CameraTween {
  private readonly fromPosition = new Vector3();
  private readonly fromTarget = new Vector3();
  private readonly toPosition = new Vector3();
  private readonly toTarget = new Vector3();
  private startedAt = 0;
  private duration = 0;
  private active = false;

  begin(fromPosition: Vector3, fromTarget: Vector3, toPosition: Vector3, toTarget: Vector3, now: number, duration: number): void {
    this.fromPosition.copy(fromPosition);
    this.fromTarget.copy(fromTarget);
    this.toPosition.copy(toPosition);
    this.toTarget.copy(toTarget);
    this.startedAt = now;
    this.duration = duration;
    this.active = true;
  }

//   Returns true when the camera is moving, false if no action
  step(now: number, position: Vector3, target: Vector3): boolean {
    if (!this.active) return false;
    const u = this.duration > 0 ? Math.min((now - this.startedAt) / this.duration, 1) : 1;
    const eased = 1 - (1 - u) ** 3;
    position.lerpVectors(this.fromPosition, this.toPosition, eased);
    target.lerpVectors(this.fromTarget, this.toTarget, eased);
    if (u >= 1) this.active = false;
    return true;
  }

  cancel(): void {
    this.active = false;
  }
}