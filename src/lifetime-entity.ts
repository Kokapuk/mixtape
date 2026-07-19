export interface LifetimeFrame {
  readonly elapsedTime: number;
  readonly deltaTime: number;
}

type LifetimeState = 'created' | 'started' | 'disposed';

/**
 * Gives long-lived project objects one consistent, guarded lifecycle.
 * Subclasses implement hooks while this class handles state and idempotency.
 */
export abstract class LifetimeEntity<TStartResult = void> {
  private state: LifetimeState = 'created';
  private startResult: TStartResult | undefined;

  get isStarted() {
    return this.state === 'started';
  }

  get isDisposed() {
    return this.state === 'disposed';
  }

  start(): TStartResult {
    if (this.isDisposed) {
      throw new Error(`${this.constructor.name} cannot be started after it was disposed`);
    }

    if (!this.isStarted) {
      this.state = 'started';

      try {
        this.startResult = this.onStart();
      } catch (error) {
        this.state = 'created';
        throw error;
      }
    }

    return this.startResult as TStartResult;
  }

  update(frame: LifetimeFrame) {
    if (!this.isStarted) return;
    this.onUpdate(frame);
  }

  dispose() {
    if (this.isDisposed) return;

    this.state = 'disposed';
    this.onDispose();
  }

  protected abstract onStart(): TStartResult;
  protected abstract onUpdate(frame: LifetimeFrame): void;
  protected abstract onDispose(): void;
}
