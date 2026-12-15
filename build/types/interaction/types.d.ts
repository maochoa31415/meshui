import type { Camera, Object3D, Vector3 } from 'three';
import type { UINode } from '../components/ui-node';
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
