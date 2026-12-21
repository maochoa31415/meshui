import type { Camera, ColorRepresentation, Object3D, Vector3 } from 'three';
import type { UINode } from '../components/ui-node';
import type { InteractionManager } from './interaction-manager';
export interface InteractionStateNames {
    readonly idle?: string;
    readonly hovered?: string;
    readonly selected?: string;
}
export interface InteractionHit {
    readonly node: UINode;
    readonly point: Vector3;
    readonly distance: number;
}
export interface InteractionEvent {
    readonly node: UINode;
    readonly hit: InteractionHit | null;
}
export interface InteractiveTargetCallbacks {
    readonly onHover?: (event: InteractionEvent) => void;
    readonly onLeave?: (event: InteractionEvent) => void;
    readonly onSelectStart?: (event: InteractionEvent) => void;
    readonly onSelectEnd?: (event: InteractionEvent) => void;
    readonly onClick?: (event: InteractionEvent) => void;
}
export interface InteractionManagerOptions {
    readonly camera?: Camera;
    readonly domElement?: HTMLElement;
    readonly stateNames?: InteractionStateNames;
    readonly occluders?: readonly Object3D[];
}
export interface GazeReticleOptions {
    readonly color?: ColorRepresentation;
    readonly hoverColor?: ColorRepresentation;
    readonly progressColor?: ColorRepresentation;
    readonly radius?: number;
    readonly hoverScale?: number;
    readonly distance?: number;
    readonly surfaceOffset?: number;
    readonly renderOrder?: number;
    readonly reticleMesh?: Object3D;
    readonly visible?: boolean;
}
export interface GazeXRSessionLike {
    addEventListener(type: string, listener: () => void): void;
    removeEventListener(type: string, listener: () => void): void;
}
export interface GazePointerOptions {
    readonly camera: Camera;
    readonly interaction: InteractionManager;
    readonly domElement?: HTMLElement;
    readonly xrSession?: GazeXRSessionLike;
    readonly dwellTime?: number;
    readonly reticle?: GazeReticleOptions | false;
    readonly enabled?: boolean;
}
