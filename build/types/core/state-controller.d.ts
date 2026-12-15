import type { ComponentStateDefinition, StyleInput, TransitionConfig } from './types';
export interface StateTransitionResult {
    readonly changed: boolean;
    readonly attributes?: StyleInput;
    readonly onSet?: () => void;
    readonly transition?: TransitionConfig;
}
export declare class StateController {
    private readonly statesMap;
    private statesRecord;
    private currentStateName;
    get currentState(): string | undefined;
    get states(): Readonly<Record<string, ComponentStateDefinition>>;
    hasState(stateName: string): boolean;
    setupState(definition: ComponentStateDefinition): void;
    transitionTo(stateName: string): StateTransitionResult;
    clear(): void;
}
