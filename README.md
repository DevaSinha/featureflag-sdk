# @flagship/sdk

TypeScript SDK for the Flagship Feature Flag Platform.

## Installation

```bash
npm install @flagship/sdk
# or
yarn add @flagship/sdk
# or
pnpm add @flagship/sdk
```

## Quick Start

### Basic Usage

```typescript
import { createClient } from '@flagship/sdk';

const client = createClient({
  apiKey: 'ff_prod_your_api_key',
  baseUrl: 'https://api.yourcompany.com', // Optional
});

// Evaluate all flags
const { flags } = await client.getFlags({
  userId: 'user-123',
  attributes: {
    country: 'IN',
    plan: 'PRO',
    beta: true
  }
});

// Check a flag
if (flags.dark_mode) {
  enableDarkMode();
}

// Evaluate a single flag
const result = await client.getFlag('new_checkout', {
  userId: 'user-123'
}, false);

console.log(result.value);   // true or false
console.log(result.variant); // 'control' or 'treatment'
console.log(result.reason);  // 'EVALUATED'
```

### Event Tracking

```typescript
// Track a single event
await client.track({
  event: 'purchase',
  userId: 'user-123',
  value: 99.99,
  flag: 'new_checkout',
  variant: 'treatment',
  properties: {
    currency: 'USD',
    items: 3
  }
});

// Track multiple events
await client.trackBatch([
  { event: 'page_view', userId: 'user-123' },
  { event: 'button_click', userId: 'user-123', properties: { button: 'checkout' } }
]);
```

## React Integration

```tsx
import { FlagshipProvider, useFlagship } from '@flagship/sdk';

// Wrap your app
function App() {
  return (
    <FlagshipProvider
      config={{ apiKey: 'ff_prod_xxx' }}
      user={{ userId: 'user-123', attributes: { plan: 'PRO' } }}
    >
      <MyApp />
    </FlagshipProvider>
  );
}

// Use in components
function CheckoutButton() {
  const { getFlag, track, loading } = useFlagship();

  if (loading) return <Spinner />;

  const useNewCheckout = getFlag('new_checkout_ui', false);

  const handleClick = () => {
    track('checkout_clicked');
    // ... handle checkout
  };

  return useNewCheckout 
    ? <NewCheckoutButton onClick={handleClick} />
    : <OldCheckoutButton onClick={handleClick} />;
}
```

## Configuration

```typescript
createClient({
  // Required
  apiKey: 'ff_prod_xxx',

  // Optional
  baseUrl: 'https://api.flagship.io', // Default
  timeout: 5000,                       // Request timeout in ms
  debug: false,                        // Enable console logging
  
  // Default values when evaluation fails
  defaults: {
    dark_mode: false,
    new_feature: false
  },

  // Callbacks
  onFlagsUpdated: (flags) => console.log('Flags updated:', flags),
  onError: (error) => console.error('SDK Error:', error)
});
```

## API Reference

### `createClient(config)`

Creates a new Flagship client instance.

### `client.getFlags(context)`

Evaluates all flags for a user. Returns `{ flags: Record<string, unknown>, cached?: boolean }`.

### `client.getFlag(key, context, defaultValue?)`

Evaluates a single flag. Returns `{ key, value, variant?, reason }`.

### `client.track(event)`

Tracks an event for analytics.

### `client.trackBatch(events)`

Tracks multiple events in a single request.

### `client.clearCache()`

Clears the local flag cache.

### `client.setCacheTTL(ms)`

Sets the cache TTL in milliseconds (default: 60000).

## License

MIT
