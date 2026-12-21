import { type Camera, Ray, Vector3 } from 'three'
import type { UINode } from '../components/ui-node'
import type { Disposable } from '../core/types'
import { GazeReticle } from './gaze-reticle'
import type { InteractionManager } from './interaction-manager'
import type {
  GazePointerOptions,
  GazeXRSessionLike,
  InteractionHit,
} from './types'

export class GazePointer implements Disposable {
  readonly reticle: GazeReticle | null

  private readonly ray = new Ray()
  private readonly origin = new Vector3()
  private readonly direction = new Vector3()

  private camera: Camera | null
  private interaction: InteractionManager | null
  private domElement: HTMLElement | null
  private xrSession: GazeXRSessionLike | null = null
  private dwellTime: number
  private _enabled: boolean
  private reticleVisibleBeforeDisable: boolean

  private domListenersAttached = false
  private manualSelecting = false
  private pointerSelecting = false
  private xrSelecting = false

  private dwellNode: UINode | null = null
  private dwellElapsed = 0
  private _dwellProgress = 0
  private dwellFired = false
  private lastTimestamp: number | null = null
  private lastHit: InteractionHit | null = null
  private disposed = false

  private readonly onPointerDown = (): void => {
    this.pointerSelecting = true
  }

  private readonly onPointerUp = (): void => {
    this.pointerSelecting = false
  }

  private readonly onXRSelectStart = (): void => {
    this.xrSelecting = true
  }

  private readonly onXRSelectEnd = (): void => {
    this.xrSelecting = false
  }

  constructor(options: GazePointerOptions) {
    this.camera = options.camera
    this.interaction = options.interaction
    this.domElement = options.domElement ?? null
    this.dwellTime = options.dwellTime && options.dwellTime > 0
      ? options.dwellTime
      : 0
    this._enabled = options.enabled ?? true

    this.reticle = options.reticle === false
      ? null
      : new GazeReticle(options.reticle)
    this.reticleVisibleBeforeDisable = this.reticle?.visible ?? true

    if (!this._enabled && this.reticle) {
      this.reticle.visible = false
    }

    if (this.domElement) {
      this.attachDomListeners()
    }

    if (options.xrSession) {
      this.setXRSession(options.xrSession)
    }
  }

  get dwellProgress(): number {
    return this._dwellProgress
  }

  get enabled(): boolean {
    return this._enabled
  }

  get isSelecting(): boolean {
    return this.manualSelecting || this.pointerSelecting || this.xrSelecting
  }

  setCamera(camera: Camera): this {
    this.camera = camera

    return this
  }

  setEnabled(enabled: boolean): this {
    if (this._enabled === enabled) {
      return this
    }

    this._enabled = enabled

    if (!enabled) {
      if (this.reticle) {
        this.reticleVisibleBeforeDisable = this.reticle.visible
        this.reticle.visible = false
      }

      this.resetDwell()
      this.manualSelecting = false
      this.pointerSelecting = false
      this.xrSelecting = false
      this.lastHit = null
      this.lastTimestamp = null
    } else if (this.reticle) {
      this.reticle.visible = this.reticleVisibleBeforeDisable
    }

    return this
  }

  setDwellTime(seconds: number | null | undefined): this {
    this.dwellTime = seconds && seconds > 0 ? seconds : 0

    if (this.dwellTime === 0) {
      this.resetDwell()
    }

    return this
  }

  setSelecting(isSelecting: boolean): this {
    this.manualSelecting = isSelecting

    return this
  }

  trigger(): void {
    if (this.disposed || !this._enabled || !this.interaction || !this.lastHit) {
      return
    }

    this.dwellElapsed = 0
    this._dwellProgress = 0
    this.dwellFired = true

    this.interaction.updateFromRay(this.ray, true)
    this.interaction.updateFromRay(this.ray, false)
  }

  setXRSession(session: GazeXRSessionLike | null): this {
    if (this.xrSession === session) {
      return this
    }

    if (this.xrSession) {
      this.xrSession.removeEventListener('selectstart', this.onXRSelectStart)
      this.xrSession.removeEventListener('selectend', this.onXRSelectEnd)
      this.xrSession = null
    }

    this.xrSelecting = false

    if (session && !this.disposed) {
      this.xrSession = session
      session.addEventListener('selectstart', this.onXRSelectStart)
      session.addEventListener('selectend', this.onXRSelectEnd)
    }

    return this
  }

  attachDomListeners(): void {
    if (!this.domElement || this.domListenersAttached || this.disposed) {
      return
    }

    this.domElement.addEventListener('pointerdown', this.onPointerDown)
    this.domElement.addEventListener('pointerup', this.onPointerUp)
    this.domElement.addEventListener('pointercancel', this.onPointerUp)
    this.domElement.addEventListener('pointerleave', this.onPointerUp)
    this.domListenersAttached = true
  }

  detachDomListeners(): void {
    if (!this.domElement || !this.domListenersAttached) {
      return
    }

    this.domElement.removeEventListener('pointerdown', this.onPointerDown)
    this.domElement.removeEventListener('pointerup', this.onPointerUp)
    this.domElement.removeEventListener('pointercancel', this.onPointerUp)
    this.domElement.removeEventListener('pointerleave', this.onPointerUp)
    this.domListenersAttached = false
  }

  update(deltaSeconds?: number): InteractionHit | null {
    if (this.disposed || !this._enabled || !this.camera || !this.interaction) {
      return null
    }

    const dt = this.resolveDeltaSeconds(deltaSeconds)

    this.camera.getWorldPosition(this.origin)
    this.camera.getWorldDirection(this.direction)
    this.ray.set(this.origin, this.direction)

    const selecting = this.isSelecting
    const hit = this.interaction.updateFromRay(this.ray, selecting)

    this.lastHit = hit
    this.updateDwell(hit, selecting, dt)

    if (this.reticle) {
      this.reticle.updateVisual(
        this.ray,
        this.camera,
        hit,
        hit !== null,
        this._dwellProgress,
      )
    }

    return hit
  }

  dispose(): void {
    if (this.disposed) {
      return
    }

    this.disposed = true
    this.detachDomListeners()
    this.setXRSession(null)
    this.reticle?.dispose()
    this.resetDwell()
    this.manualSelecting = false
    this.pointerSelecting = false
    this.xrSelecting = false
    this.lastHit = null
    this.lastTimestamp = null
    this.camera = null
    this.interaction = null
    this.domElement = null
  }

  private resolveDeltaSeconds(deltaSeconds?: number): number {
    if (deltaSeconds !== undefined && Number.isFinite(deltaSeconds)) {
      this.lastTimestamp = null

      return Math.max(0, deltaSeconds)
    }

    const now = typeof performance !== 'undefined' ? performance.now() : 0
    const dt = this.lastTimestamp === null
      ? 0
      : Math.min(0.1, Math.max(0, (now - this.lastTimestamp) / 1000))

    this.lastTimestamp = now

    return dt
  }

  private updateDwell(
    hit: InteractionHit | null,
    isSelecting: boolean,
    dt: number,
  ): void {
    if (this.dwellTime <= 0 || !hit) {
      this.resetDwell()

      return
    }

    if (hit.node !== this.dwellNode) {
      this.dwellNode = hit.node
      this.dwellElapsed = 0
      this._dwellProgress = 0
      this.dwellFired = false
    }

    if (isSelecting) {
      this.dwellElapsed = 0
      this._dwellProgress = 0
      this.dwellFired = true

      return
    }

    if (this.dwellFired) {
      this._dwellProgress = 0

      return
    }

    this.dwellElapsed = Math.min(this.dwellElapsed + dt, this.dwellTime)
    this._dwellProgress = this.dwellElapsed / this.dwellTime

    if (this.dwellElapsed >= this.dwellTime && this.interaction) {
      this.dwellFired = true
      this._dwellProgress = 0
      this.interaction.updateFromRay(this.ray, true)
      this.interaction.updateFromRay(this.ray, false)
    }
  }

  private resetDwell(): void {
    this.dwellNode = null
    this.dwellElapsed = 0
    this._dwellProgress = 0
    this.dwellFired = false
  }
}
