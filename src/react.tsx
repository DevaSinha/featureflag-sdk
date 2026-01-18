import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { FlagshipClient, createClient } from './client';
import type { FlagshipConfig, UserContext, FlagsResult } from './types';

interface FlagshipContextValue {
    client: FlagshipClient | null;
    flags: Record<string, unknown>;
    loading: boolean;
    error: Error | null;
    getFlag: <T = unknown>(key: string, defaultValue?: T) => T;
    track: (event: string, value?: number, properties?: Record<string, unknown>) => void;
    refresh: () => Promise<void>;
}

const FlagshipContext = createContext<FlagshipContextValue | null>(null);

interface FlagshipProviderProps {
    config: FlagshipConfig;
    user: UserContext;
    children: ReactNode;
}

/**
 * Flagship React Provider
 * 
 * @example
 * ```tsx
 * <FlagshipProvider
 *   config={{ apiKey: 'ff_prod_xxx' }}
 *   user={{ userId: 'user-123', attributes: { plan: 'PRO' } }}
 * >
 *   <App />
 * </FlagshipProvider>
 * ```
 */
export function FlagshipProvider({ config, user, children }: FlagshipProviderProps) {
    const [client] = useState(() => createClient(config));
    const [flags, setFlags] = useState<Record<string, unknown>>({});
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<Error | null>(null);

    const fetchFlags = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const result = await client.getFlags(user);
            setFlags(result.flags);
        } catch (err) {
            setError(err as Error);
        } finally {
            setLoading(false);
        }
    }, [client, user]);

    useEffect(() => {
        fetchFlags();
    }, [fetchFlags]);

    const getFlag = useCallback(<T = unknown>(key: string, defaultValue?: T): T => {
        return (flags[key] ?? defaultValue) as T;
    }, [flags]);

    const track = useCallback((event: string, value?: number, properties?: Record<string, unknown>) => {
        client.track({
            event,
            userId: user.userId,
            value,
            properties,
        });
    }, [client, user.userId]);

    const value: FlagshipContextValue = {
        client,
        flags,
        loading,
        error,
        getFlag,
        track,
        refresh: fetchFlags,
    };

    return (
        <FlagshipContext.Provider value={value}>
            {children}
        </FlagshipContext.Provider>
    );
}

/**
 * Hook to access Flagship flags and methods
 * 
 * @example
 * ```tsx
 * function MyComponent() {
 *   const { getFlag, track, loading } = useFlagship();
 *   
 *   if (loading) return <Spinner />;
 *   
 *   const showNewUI = getFlag('new_checkout_ui', false);
 *   
 *   return showNewUI ? <NewCheckout /> : <OldCheckout />;
 * }
 * ```
 */
export function useFlagship(): FlagshipContextValue {
    const context = useContext(FlagshipContext);
    if (!context) {
        throw new Error('useFlagship must be used within a FlagshipProvider');
    }
    return context;
}
