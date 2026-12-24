import type { UpdatableNode } from './types';
export interface RequestUpdateParams {
    readonly node: UpdatableNode;
    readonly flags: number;
}
export declare class UpdateScheduler {
    private readonly components;
    private readonly componentsById;
    private readonly pendingFlags;
    private readonly activeTransitions;
    private readonly visualNodesBuffer;
    private readonly dirtyRootsBuffer;
    private lastTickMs;
    register(node: UpdatableNode): void;
    unregister(node: UpdatableNode): void;
    registerActiveTransition(node: UpdatableNode): void;
    unregisterActiveTransition(node: UpdatableNode): void;
    hasPendingFlag(nodeId: number, flag: number): boolean;
    clearPendingFlags(nodeId: number, flags: number): void;
    requestUpdate(params: RequestUpdateParams): void;
    update(deltaSeconds?: number): void;
    get registeredCount(): number;
    private markSubtreeDirty;
    private runVisualFastPath;
    private collectDirtyRoots;
    private stepActiveTransitions;
    private resolveDeltaSeconds;
    private traverseParsing;
    private traverseMeasure;
    private traverseUpdates;
}
