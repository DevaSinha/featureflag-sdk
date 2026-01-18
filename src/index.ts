// Core client
export { FlagshipClient, createClient } from './client';

// Types
export type {
    FlagshipConfig,
    UserContext,
    FlagsResult,
    FlagResult,
    TrackEvent,
    ApiResponse,
} from './types';

// React hook (optional - for React projects)
export { useFlagship, FlagshipProvider } from './react';
