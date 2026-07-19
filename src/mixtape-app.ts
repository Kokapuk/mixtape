import { DebugCameraFlight } from './debug-camera-flight';
import { SceneEnvironment } from './environment';
import { JewelCase } from './jewel-case-model';
import { LifetimeEntity, type LifetimeFrame } from './lifetime-entity';
import { RenderingPipeline } from './rendering';
import { MixtapeScene } from './scene';

export class MixtapeApp extends LifetimeEntity<Promise<void>> {
  private readonly stage: MixtapeScene;
  private readonly rendering: RenderingPipeline;
  private readonly environment: SceneEnvironment;
  private jewelCase: JewelCase | null = null;
  private debugCameraFlight: DebugCameraFlight | null = null;

  constructor(container: HTMLElement) {
    super();

    this.stage = new MixtapeScene();
    this.rendering = new RenderingPipeline(this.stage.scene, container, (frame) =>
      this.update(frame),
    );
    this.environment = new SceneEnvironment(this.stage.scene, this.rendering.renderer);
  }

  begin() {
    return this.jewelCase?.begin() ?? false;
  }

  enableDebugCameraFlight() {
    if (this.debugCameraFlight || this.isDisposed) return;

    this.debugCameraFlight = new DebugCameraFlight();
    this.debugCameraFlight.start();
  }

  protected onStart() {
    this.stage.start();
    this.rendering.start();
    // this.enableDebugCameraFlight();

    const environmentReady = this.environment.start();
    const jewelCaseReady = JewelCase.load(this.stage.scene, this.stage.reflectionMaterial).then(
      (jewelCase) => {
        if (this.isDisposed) {
          jewelCase.dispose();
          return;
        }

        this.jewelCase = jewelCase;
        jewelCase.start();
      },
    );

    return Promise.all([environmentReady, jewelCaseReady]).then(() => undefined);
  }

  protected onUpdate(frame: LifetimeFrame) {
    this.stage.update(frame);
    this.environment.update(frame);
    this.jewelCase?.update(frame);
    this.debugCameraFlight?.update(frame);
  }

  protected onDispose() {
    // Stop frame callbacks before releasing anything they can reference.
    this.rendering.dispose();
    this.debugCameraFlight?.dispose();
    this.debugCameraFlight = null;
    this.jewelCase?.dispose();
    this.jewelCase = null;
    this.environment.dispose();
    this.stage.dispose();
  }
}
