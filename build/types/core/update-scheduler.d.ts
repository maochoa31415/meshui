import type { UpdatableNode } from './types';
export interface RequestUpdateParams {
    readonly node: UpdatableNode;
    readonly flags: number;
}
export declare class UpdateScheduler {
    private readonly components;
    private readonly pendingFlags;
    private readonly activeTransitions;
    private lastTickMs;
    register(node: UpdatableNode): void;
    unregister(node: UpdatableNode): void;
    registerActiveTransition(node: UpdatableNode): void;
    unregisterActiveTransition(node: UpdatableNode): void;
    requestUpdate(params: RequestUpdateParams): void;
    update(deltaSeconds?: number): void;
    get registeredCount(): number;
    private stepActiveTransitions;
    private resolveDeltaSeconds;
    private traverseParsing;
    private traverseUpdates;
}
