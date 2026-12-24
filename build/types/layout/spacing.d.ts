import type { ResolvedSpacing, SpacingValue } from '../core/types';
export interface MutableResolvedSpacing {
    top: number;
    right: number;
    bottom: number;
    left: number;
}
export declare function writeResolvedSpacing(value: SpacingValue, out: MutableResolvedSpacing): ResolvedSpacing;
export declare function toResolvedSpacing(value: SpacingValue | ResolvedSpacing, out: MutableResolvedSpacing): ResolvedSpacing;
export declare function resolveSpacing(value: SpacingValue): ResolvedSpacing;
