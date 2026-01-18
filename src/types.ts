/** User context for flag evaluation */
export interface UserContext {
    /** Unique identifier for the user */
    userId: string;
    /** Custom attributes for targeting rules */
    attributes?: Record<string, string | number | boolean>;
}

/** SDK configuration options */
export interface FlagshipConfig {
    /** API key from your Flagship dashboard */
    apiKey: string;
    /** Base URL of the evaluation API (default: https://api.flagship.io) */
    baseUrl?: string;
    /** Request timeout in milliseconds (default: 5000) */
    timeout?: number;
    /** Enable debug logging (default: false) */
    debug?: boolean;
    /** Default values to use when evaluation fails */
    defaults?: Record<string, unknown>;
    /** Callback when flags are fetched */
    onFlagsUpdated?: (flags: Record<string, unknown>) => void;
    /** Callback on errors */
    onError?: (error: Error) => void;
}

/** Result of evaluating all flags */
export interface FlagsResult {
    /** Flag key to value mapping */
    flags: Record<string, unknown>;
    /** Whether the response came from cache */
    cached?: boolean;
}

/** Result of evaluating a single flag */
export interface FlagResult<T = unknown> {
    /** Flag key */
    key: string;
    /** Evaluated value */
    value: T;
    /** Variant key (for multivariate flags) */
    variant?: string;
    /** Evaluation reason */
    reason: 'EVALUATED' | 'FLAG_NOT_FOUND' | 'FLAG_DISABLED' | 'DEFAULT' | 'ERROR';
}

/** Event to track */
export interface TrackEvent {
    /** Event name */
    event: string;
    /** User ID */
    userId: string;
    /** Numeric value (optional, for revenue/metrics) */
    value?: number;
    /** Associated flag key (optional) */
    flag?: string;
    /** Variant key (optional) */
    variant?: string;
    /** Custom properties */
    properties?: Record<string, unknown>;
}

/** API response types */
export interface ApiResponse<T> {
    success: boolean;
    data?: T;
    error?: string;
}
