import type {
    FlagshipConfig,
    UserContext,
    FlagsResult,
    FlagResult,
    TrackEvent,
    ApiResponse,
} from './types';

const DEFAULT_TIMEOUT = 5000;
const DEFAULT_BASE_URL = 'http://localhost:8080';

/**
 * Flagship SDK Client
 * 
 * @example
 * ```typescript
 * const client = new FlagshipClient({
 *   apiKey: 'ff_prod_xxx...',
 *   baseUrl: 'https://api.yourcompany.com'
 * });
 * 
 * const flags = await client.getFlags({ userId: 'user-123' });
 * console.log(flags.flags.dark_mode); // true or false
 * ```
 */
export class FlagshipClient {
    private config: Required<Pick<FlagshipConfig, 'apiKey' | 'baseUrl' | 'timeout' | 'debug'>> &
        Pick<FlagshipConfig, 'defaults' | 'onFlagsUpdated' | 'onError'>;
    private cache: Map<string, { flags: Record<string, unknown>; timestamp: number }> = new Map();
    private cacheTTL = 60000; // 1 minute

    constructor(config: FlagshipConfig) {
        this.config = {
            apiKey: config.apiKey,
            baseUrl: config.baseUrl || DEFAULT_BASE_URL,
            timeout: config.timeout || DEFAULT_TIMEOUT,
            debug: config.debug || false,
            defaults: config.defaults,
            onFlagsUpdated: config.onFlagsUpdated,
            onError: config.onError,
        };

        if (!this.config.apiKey) {
            throw new Error('Flagship SDK: apiKey is required');
        }
    }

    /**
     * Evaluate all flags for a user
     */
    async getFlags(context: UserContext): Promise<FlagsResult> {
        const cacheKey = this.getCacheKey(context);

        // Check cache
        const cached = this.cache.get(cacheKey);
        if (cached && Date.now() - cached.timestamp < this.cacheTTL) {
            this.log('Returning cached flags');
            return { flags: cached.flags, cached: true };
        }

        try {
            const response = await this.request<{ flags: Record<string, unknown> }>('/sdk/flags', {
                method: 'POST',
                body: JSON.stringify({
                    userId: context.userId,
                    attributes: context.attributes || {},
                }),
            });

            if (response.success && response.data) {
                const flags = response.data.flags;

                // Update cache
                this.cache.set(cacheKey, { flags, timestamp: Date.now() });

                // Notify callback
                this.config.onFlagsUpdated?.(flags);

                return { flags };
            }

            throw new Error(response.error || 'Failed to fetch flags');
        } catch (error) {
            this.handleError(error as Error);
            return { flags: this.config.defaults || {} };
        }
    }

    /**
     * Evaluate a single flag
     */
    async getFlag<T = unknown>(key: string, context: UserContext, defaultValue?: T): Promise<FlagResult<T>> {
        try {
            const response = await this.request<FlagResult<T>>(`/sdk/flag/${key}`, {
                method: 'POST',
                body: JSON.stringify({
                    userId: context.userId,
                    attributes: context.attributes || {},
                }),
            });

            if (response.success && response.data) {
                return response.data;
            }

            throw new Error(response.error || 'Failed to fetch flag');
        } catch (error) {
            this.handleError(error as Error);
            return {
                key,
                value: (defaultValue ?? this.config.defaults?.[key] ?? null) as T,
                reason: 'ERROR',
            };
        }
    }

    /**
     * Track an event (for experiment metrics)
     */
    async track(event: TrackEvent): Promise<void> {
        try {
            await this.request('/sdk/events', {
                method: 'POST',
                body: JSON.stringify(event),
            });
            this.log(`Event tracked: ${event.event}`);
        } catch (error) {
            this.handleError(error as Error);
        }
    }

    /**
     * Track multiple events in a batch
     */
    async trackBatch(events: TrackEvent[]): Promise<void> {
        try {
            await this.request('/sdk/events/batch', {
                method: 'POST',
                body: JSON.stringify({ events }),
            });
            this.log(`Batch tracked: ${events.length} events`);
        } catch (error) {
            this.handleError(error as Error);
        }
    }

    /**
     * Clear the local flag cache
     */
    clearCache(): void {
        this.cache.clear();
        this.log('Cache cleared');
    }

    /**
     * Set cache TTL in milliseconds
     */
    setCacheTTL(ttl: number): void {
        this.cacheTTL = ttl;
    }

    private async request<T>(path: string, options: RequestInit): Promise<ApiResponse<T>> {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), this.config.timeout);

        try {
            const response = await fetch(`${this.config.baseUrl}${path}`, {
                ...options,
                signal: controller.signal,
                headers: {
                    'Content-Type': 'application/json',
                    'X-API-Key': this.config.apiKey,
                    ...options.headers,
                },
            });

            clearTimeout(timeoutId);

            const data = await response.json();

            if (!response.ok) {
                return { success: false, error: data.error || `HTTP ${response.status}` };
            }

            return { success: true, data: data.data || data };
        } catch (error) {
            clearTimeout(timeoutId);

            if ((error as Error).name === 'AbortError') {
                return { success: false, error: 'Request timeout' };
            }

            return { success: false, error: (error as Error).message };
        }
    }

    private getCacheKey(context: UserContext): string {
        return `${context.userId}:${JSON.stringify(context.attributes || {})}`;
    }

    private handleError(error: Error): void {
        this.log(`Error: ${error.message}`, 'error');
        this.config.onError?.(error);
    }

    private log(message: string, level: 'log' | 'error' = 'log'): void {
        if (this.config.debug) {
            console[level](`[Flagship] ${message}`);
        }
    }
}

/**
 * Create a Flagship client instance
 */
export function createClient(config: FlagshipConfig): FlagshipClient {
    return new FlagshipClient(config);
}
