import type { StyleStore } from './style-store';
import type { StyleInput, TransitionConfig } from './types';
export declare const Easings: {
    readonly linear: (t: number) => number;
    readonly easeOutQuad: (t: number) => number;
    readonly easeInOutQuad: (t: number) => number;
    readonly easeOutCubic: (t: number) => number;
};
export interface StartTransitionParams {
    readonly styles: StyleStore;
    readonly attributes: StyleInput;
    readonly transition: TransitionConfig;
}
export interface StepTransitionResult {
    readonly values: StyleInput;
    readonly hasValues: boolean;
    readonly hasActive: boolean;
}
export declare class TransitionController {
    private readonly numericTracks;
    private readonly colorTracks;
    private readonly stepOutput;
    get hasActive(): boolean;
    start(params: StartTransitionParams): StyleInput | null;
    step(deltaSeconds: number): StepTransitionResult;
    cancel(): void;
}
