# Auto-Loading & Auto-Logout Analysis Report

## Executive Summary

Your application has two automatic behaviors:

1. **Auto-Loading**: Pages periodically fetch data from the backend at fixed intervals
2. **Auto-Logout**: Users are automatically logged out when their JWT token expires (24 hours by default)

Both behaviors are by design but can cause issues if not properly configured or handled.

---

## Part 1: Auto-Loading Behavior

### Where Data Auto-Refreshes

| Page | File | Interval | What Loads |
|------|------|----------|-----------|
| **Customers** | `seller1/src/pages/customers/CustomersPage.tsx:646` | **60 seconds** | Orders, Bookings, Inquiries |
| **Bookings** | `seller1/src/components/bookings/BookingsPage.tsx:223` | **30 seconds** | Booking list & stats |
| **Orders** | `seller1/src/components/orders/OrdersPage.tsx` | **NONE** | Only loads once on mount |
| **Messages** | `seller1/src/pages/communication/MessagesPage.tsx:450` | **Dynamic** | Smart refresh (focus/visibility) |

### Code Example: CustomersPage Auto-Refresh

```typescript
// Lines 642-650 in CustomersPage.tsx
useEffect(() => {
  void loadCustomers();  // Load immediately on mount

  const intervalId = window.setInterval(() => {
    void loadCustomers();  // Then repeat every 60 seconds
  }, 60000);

  return () => window.clearInterval(intervalId);  // Cleanup on unmount
}, [loadCustomers]);
```

### Why This Happens

The app uses polling (periodic API calls) instead of real-time updates. This is implemented in pages to:
- Keep data "fresh" automatically
- Show live updates without user refreshing
- Maintain consistency when other sellers update orders/bookings

### Consequences

- 🔴 **Unnecessary API Calls**: ~1 call/min for Customers, ~2 calls/min for Bookings
- 🔴 **Wasted Bandwidth**: Even if no data changed
- 🔴 **Battery Drain**: Especially on mobile devices
- 🔴 **Server Load**: Constant polling from all active users

---

## Part 2: Auto-Logout Behavior

### Token Expiration Flow

```
┌─────────────────────────────────────────────────────────────────┐
│ BACKEND (Server1)                                               │
├─────────────────────────────────────────────────────────────────┤
│ JWT Token Expiration: env.jwtExpiresIn || '24h'                │
│ Location: server1/src/config/env.js:11                          │
│                                                                 │
│ signAccessToken(payload) {                                      │
│   return jwt.sign(payload, jwtSecret, {                         │
│     expiresIn: '24h'  ← DEFAULT EXPIRATION                      │
│   });                                                           │
│ }                                                               │
└─────────────────────────────────────────────────────────────────┘
                           │
                           │ Token Stored in localStorage
                           ↓
┌─────────────────────────────────────────────────────────────────┐
│ FRONTEND (seller1)                                              │
├─────────────────────────────────────────────────────────────────┤
│ AuthContext.tsx                                                 │
│                                                                 │
│ 1. Parse JWT & extract 'exp' claim                             │
│    getSessionExpiryFromToken(token) → timestamp (ms)           │
│                                                                 │
│ 2. Store expiration in localStorage                            │
│    localStorage.setItem('sellerSessionExpiresAt', expiresAt)   │
│                                                                 │
│ 3. Calculate remaining time                                    │
│    remainingMs = expiresAt - Date.now()                        │
│                                                                 │
│ 4. Schedule logout at expiration time                          │
│    setTimeout(() => clearPersistedAuth(), remainingMs)         │
└─────────────────────────────────────────────────────────────────┘
                           │
                           │ After 24 hours
                           ↓
┌─────────────────────────────────────────────────────────────────┐
│ User is LOGGED OUT                                              │
│ - Token cleared from localStorage                               │
│ - Session data cleared                                          │
│ - User redirected to login page                                │
└─────────────────────────────────────────────────────────────────┘
```

### Key Code: Auto-Logout Timer

**File**: `seller1/src/contexts/AuthContext.tsx` (Lines 342-361)

```typescript
useEffect(() => {
  if (!token || !sessionExpiresAt) return;

  // Calculate how many milliseconds until token expires
  const remainingMs = sessionExpiresAt - Date.now();
  
  // If already expired, clear immediately
  if (remainingMs <= 0) {
    clearPersistedAuth();
    setToken(null);
    setCurrentUser(null);
    setSessionExpiresAt(null);
    return;
  }

  // Schedule logout for EXACTLY when token expires
  const timeout = setTimeout(() => {
    clearPersistedAuth();
    setToken(null);
    setCurrentUser(null);
    setSessionExpiresAt(null);
  }, remainingMs);  // ← Runs after remaining milliseconds

  return () => clearTimeout(timeout);
}, [token, sessionExpiresAt]);
```

### Session Restoration on App Startup

**File**: `seller1/src/contexts/AuthContext.tsx` (Lines 292-330)

```typescript
useEffect(() => {
  const storedToken = localStorage.getItem('sellerToken');
  const storedUser = localStorage.getItem('sellerUser');
  const storedExpiry = localStorage.getItem('sellerSessionExpiresAt');

  if (storedToken && storedUser) {
    // Get expiration time (from JWT payload)
    const expiresAt = getSessionExpiryFromToken(storedToken);

    // 🔴 PROBLEM: If token already expired, clear it immediately
    if (Date.now() >= expiresAt) {
      clearPersistedAuth();
      return;  // ← User logged out on app restart
    }

    // Restore session and set new logout timer
    setToken(storedToken);
    setCurrentUser(parsedUser);
    
    // Sync profile data from backend
    syncUserFromBackend(storedToken, expiresAt);
  }
}, []);
```

### When Logout Happens

1. **On App Startup**: Checks if stored token is expired → logs out if yes
2. **During Active Session**: `setTimeout` fires after remaining milliseconds
3. **On Tab/Window Closure**: Doesn't sync across tabs (potential issue)

---

## Part 3: Issues & Problems

### 🔴 Issue 1: Users Logged Out During Active Sessions

**Problem**: User works for 23 hours, then during any page navigation/refresh:
- Token is checked and found to be expired (exactly 24h later)
- User is logged out mid-work
- All unsaved data is lost (if using frontend state)

**Code Location**: `AuthContext.tsx:342-361` (the logout timer)

**Example**:
```
Login: 2:00 PM Monday
Logout: 2:00 PM Tuesday (exactly 24 hours)
User Impact: "I was working and suddenly got logged out!"
```

### 🔴 Issue 2: No Session Extension

**Problem**: There's NO mechanism to extend or refresh the token.

**Current Flow**:
```
Login → 24h Timer Starts → 24h Expires → Logout (No Refresh)
```

**Expected Flow** (with refresh token):
```
Login → 24h Timer → User Activity → Token Refreshed → Timer Resets
```

### 🔴 Issue 3: Server-Side Token Revocation Not Handled

**Problem**: If token becomes invalid on server (manually revoked, user banned), client doesn't know.

**Code Location**: `seller1/src/services/apiClient.ts`

```typescript
export const apiRequest = async (path: string, options: ApiRequestOptions = {}) => {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  // 🔴 NO SPECIAL HANDLING FOR 401 (Unauthorized)
  if (!response.ok) {
    const error = new Error(data?.message || 'Request failed');
    throw error;
  }
};
```

**Scenario**: 
- Token is revoked on server
- Client keeps using it
- Gets 401 response but doesn't logout
- User sees errors but doesn't understand why

### 🔴 Issue 4: Data Loading is Wasteful

**Problem**: Pages auto-refresh even when:
- No new data exists
- User is on another tab (invisible)
- Network is slow/metered

**Current Polling Intervals**:
- Customers: 60 seconds = 1,440 requests/day
- Bookings: 30 seconds = 2,880 requests/day
- Even for inactive pages (not visible)

### 🔴 Issue 5: No Sync Across Multiple Tabs

**Problem**: If you open seller dashboard in 2 tabs:
- Both have independent logout timers
- Both make independent API calls
- No coordination between tabs

---

## Part 4: Solutions

### Solution 1: Implement Token Refresh Mechanism

**Problem**: 24-hour hard expiration

**Solution**: Use short-lived access tokens + long-lived refresh tokens

```javascript
// Backend: server1/src/modules/identity/services/tokenService.js
signAccessToken(payload) {
  return jwt.sign(payload, env.jwtSecret, { 
    expiresIn: '1h'  // SHORT: 1 hour
  });
}

signRefreshToken(payload) {
  return jwt.sign(payload, env.jwtRefreshSecret, { 
    expiresIn: '7d'  // LONG: 7 days
  });
}

// Frontend: seller1/src/services/apiClient.ts
export const apiRequest = async (path: string, options: ApiRequestOptions = {}) => {
  let token = options.token;
  
  // Check if access token will expire soon (< 5 minutes)
  if (isTokenExpiringSoon(token)) {
    // Refresh the token before making request
    token = await refreshAccessToken();
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: { Authorization: `Bearer ${token}` }
  });

  // Handle 401: Token invalid/revoked on server
  if (response.status === 401) {
    logout();  // Force logout
    throw new Error('Session expired');
  }
};
```

### Solution 2: Add Logout Warning Before Expiration

**Problem**: Users shocked by sudden logout

**Solution**: Warn 5 minutes before expiration

```typescript
// seller1/src/contexts/AuthContext.tsx
useEffect(() => {
  if (!token || !sessionExpiresAt) return;

  const remainingMs = sessionExpiresAt - Date.now();
  if (remainingMs <= 0) {
    logout();
    return;
  }

  // Warn user 5 minutes before logout
  const warningMs = remainingMs - 5 * 60 * 1000;
  if (warningMs > 0) {
    const warningTimeout = setTimeout(() => {
      toast.warning(
        'Your session will expire in 5 minutes. Click to extend.',
        {
          duration: Infinity,
          action: {
            label: 'Extend Session',
            onClick: () => extendSession()  // Call refresh token endpoint
          }
        }
      );
    }, warningMs);
    
    // Clear warning timeout if component unmounts
    return () => clearTimeout(warningTimeout);
  }

  // Logout after token expires
  const logoutTimeout = setTimeout(logout, remainingMs);
  return () => clearTimeout(logoutTimeout);
}, [token, sessionExpiresAt]);
```

### Solution 3: Smart Auto-Refresh (Don't Refresh Hidden Tabs)

**Problem**: Pages auto-refresh even when not visible

**Solution**: Only refresh active tabs

```typescript
// seller1/src/pages/customers/CustomersPage.tsx
useEffect(() => {
  const loadCustomersIfVisible = () => {
    if (document.hidden) {
      return;  // Don't refresh if page is hidden
    }
    void loadCustomers();
  };

  // Load immediately if visible
  if (!document.hidden) {
    void loadCustomers();
  }

  // Set up interval
  const intervalId = window.setInterval(loadCustomersIfVisible, 60000);

  // Listen to visibility changes
  const handleVisibilityChange = () => {
    if (!document.hidden) {
      // Page just became visible - refresh immediately
      void loadCustomers();
    }
  };

  document.addEventListener('visibilitychange', handleVisibilityChange);

  return () => {
    window.clearInterval(intervalId);
    document.removeEventListener('visibilitychange', handleVisibilityChange);
  };
}, [loadCustomers]);
```

### Solution 4: Make Refresh Intervals Configurable

**Problem**: Fixed intervals for all pages

**Solution**: Config-based intervals with user preferences

```typescript
// seller1/src/config/refreshConfig.ts
export const REFRESH_INTERVALS = {
  CUSTOMERS: process.env.REACT_APP_REFRESH_CUSTOMERS || 60000,  // 60s
  BOOKINGS: process.env.REACT_APP_REFRESH_BOOKINGS || 30000,    // 30s
  ORDERS: process.env.REACT_APP_REFRESH_ORDERS || 0,            // Disabled
  MESSAGES: process.env.REACT_APP_REFRESH_MESSAGES || 15000,    // 15s
};

// Env file (.env.local)
REACT_APP_REFRESH_CUSTOMERS=60000
REACT_APP_REFRESH_BOOKINGS=120000
REACT_APP_REFRESH_ORDERS=0
```

### Solution 5: Sync Logout Across Multiple Tabs

**Problem**: 2 tabs have independent logout timers

**Solution**: Use `storage` event listener

```typescript
// seller1/src/contexts/AuthContext.tsx
useEffect(() => {
  const handleStorageChange = (event: StorageEvent) => {
    if (event.key === 'sellerToken') {
      // Token was cleared in another tab
      if (!event.newValue) {
        logout();
      }
    }
  };

  window.addEventListener('storage', handleStorageChange);
  return () => window.removeEventListener('storage', handleStorageChange);
}, []);
```

---

## Part 5: Configuration Recommendations

### For Development/Testing

```bash
# .env.local
JWT_EXPIRES_IN=1h          # Short expiration for testing
REACT_APP_REFRESH_CUSTOMERS=30000
REACT_APP_REFRESH_BOOKINGS=15000
```

### For Production

```bash
# .env.production
JWT_EXPIRES_IN=24h         # or 7d with refresh tokens
JWT_REFRESH_EXPIRES_IN=7d
REACT_APP_REFRESH_CUSTOMERS=300000  # 5 minutes
REACT_APP_REFRESH_BOOKINGS=60000    # 1 minute
```

---

## Part 6: Quick Fixes

### Remove Auto-Refresh from OrdersPage (Already Done ✅)
✅ OrdersPage doesn't have auto-refresh - keep it that way

### Adjust Refresh Intervals

**Current**:
```
CustomersPage: 60s (1 req/min)
BookingsPage: 30s (2 req/min)
```

**Recommended**:
```
CustomersPage: 300s (1 req / 5 min) - less frequent
BookingsPage: 120s (1 req / 2 min) - moderate
OrdersPage: 0s (on-demand only)
```

### Add Token Expiration Check

**Add this to your AuthContext**:
```typescript
const isTokenExpiringSoon = (expiryTime: number): boolean => {
  const minutesUntilExpiry = (expiryTime - Date.now()) / 60000;
  return minutesUntilExpiry < 5; // True if expires in < 5 minutes
};
```

---

## Summary Table

| Aspect | Current Behavior | Issue | Recommendation |
|--------|------------------|-------|-----------------|
| **Token Expiry** | 24 hours hard limit | Sudden logout | Implement refresh tokens |
| **Customers Refresh** | Every 60s | Wasteful | Every 5 minutes |
| **Bookings Refresh** | Every 30s | Too frequent | Every 2 minutes |
| **Orders Refresh** | None | ✅ Good | Keep as is |
| **Logout Warning** | None | Surprise logout | 5 min warning before logout |
| **Cross-Tab Sync** | No sync | Inconsistent state | Use `storage` event listener |
| **401 Handling** | No special handling | Unclear errors | Logout on 401 response |
| **Hidden Tab Refresh** | Still refreshes | Battery drain | Skip when `document.hidden` |

---

## Files to Modify

Priority order for fixes:

1. ✅ **AuthContext.tsx** - Add 401 handling, warning, cross-tab sync
2. ✅ **CustomersPage.tsx** - Reduce refresh interval, skip when hidden
3. ✅ **BookingsPage.tsx** - Reduce refresh interval, skip when hidden
4. ✅ **apiClient.ts** - Add 401 response handler
5. ✅ **tokenService.js** (server) - Implement refresh tokens

