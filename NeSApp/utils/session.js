
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { ENDPOINTS } from './api';
import useAuthStore from '../store/authStore';
import { getAvailableRoles } from './roleHelpers';

const nativeFetch = global.fetch.bind(global);

// 'expo_ios' | 'expo_android' | 'expo_web' -- stored as DailyActivity/Event.platform
const CLIENT_PLATFORM = `expo_${Platform.OS}`;

let refreshPromise = null;
let installed = false;

function getHeader(headers, name) {
    return new Headers(headers || {}).get(name);
}

function withHeaders(options, changes) {
    const headers = new Headers(options?.headers || {});

    Object.entries(changes).forEach(([key, value]) => {
        headers.set(key, value);
    });

    return { ...options, headers };
}

function isAuthEndpoint(url) {
    const path = String(url);

    return [
        ENDPOINTS.auth.login,
        ENDPOINTS.auth.register,
        ENDPOINTS.auth.refresh,
        ENDPOINTS.auth.logout,
    ].some((endpoint) => path.startsWith(endpoint));
}

async function requestTokenRefresh(refreshToken) {
    const response = await nativeFetch(
        ENDPOINTS.auth.refresh,
        {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-Client-Platform': CLIENT_PLATFORM,
            },
            body: JSON.stringify({
                refresh: refreshToken,
            }),
        }
    );

    if (response.status === 400 || response.status === 401) {
        return { status: 'invalid' };
    }

    if (!response.ok) {
        throw new Error(
            `Token refresh failed: HTTP ${response.status}`
        );
    }

    const data = await response.json();

    if (!data.access) {
        throw new Error('Refresh response has no access token.');
    }

    return {
        status: 'success',
        access: data.access,
        refresh: data.refresh || refreshToken,
    };
}

export async function refreshSession() {
    if (refreshPromise) {
        return refreshPromise;
    }

    refreshPromise = (async () => {
        const state = useAuthStore.getState();

        const refreshToken =
            state.refreshToken ||
            await AsyncStorage.getItem('refresh_token');

        if (!refreshToken) {
            await useAuthStore.getState().clearAuth();
            return null;
        }

        const result = await requestTokenRefresh(refreshToken);

        if (result.status === 'invalid') {
            await useAuthStore.getState().clearAuth();
            return null;
        }

        // If a different account logged in or the user
        // logged out while refresh was running, discard it.
        const latestRefresh =
            await AsyncStorage.getItem('refresh_token');

        if (latestRefresh !== refreshToken) {
            return null;
        }

        await useAuthStore.getState().updateTokens(
            result.access,
            result.refresh
        );

        return result.access;
    })();

    try {
        return await refreshPromise;
    } finally {
        refreshPromise = null;
    }
}

export async function restoreSession() {
    const state = useAuthStore.getState();

    let saved = {};
    let user = null;

    const applySession = async (sessionUser, access, refresh) => {
        await state.setAuth(sessionUser, access, refresh);

        // Only restore the saved role if they still have it -- e.g. not an
        // author role switched off after they left the platform as an author.
        const stillHasSavedRole = getAvailableRoles(sessionUser).some(
            (item) => item.role === saved.current_role
        );

        if (
            saved.current_role &&
            saved.current_role !== sessionUser.default_login_role &&
            stillHasSavedRole
        ) {
            await useAuthStore.getState().setCurrentRole(
                saved.current_role
            );
        }
    };

    try {
        const values = await AsyncStorage.multiGet([
            'access_token',
            'refresh_token',
            'user',
            'current_role',
        ]);

        saved = Object.fromEntries(values);

        if (!saved.user || !saved.refresh_token) {
            await state.clearAuth();
            return;
        }

        user = JSON.parse(saved.user);

        let accessToken = saved.access_token;

        if (accessToken) {
            const response = await nativeFetch(
                ENDPOINTS.auth.me,
                {
                    headers: {
                        Authorization: `Bearer ${accessToken}`,
                        'X-Client-Platform': CLIENT_PLATFORM,
                    },
                }
            );

            if (response.ok) {
                // Use the fresh user (balances, profiles)
                // instead of the cached copy.
                user = await response.json();
            } else if (response.status === 401) {
                accessToken = null;
            } else {
                throw new Error(
                    `Session validation failed: ${response.status}`
                );
            }
        }

        if (!accessToken) {
            const result = await requestTokenRefresh(
                saved.refresh_token
            );

            if (result.status === 'invalid') {
                await state.clearAuth();
                return;
            }

            accessToken = result.access;
            saved.refresh_token = result.refresh;

            // The first /me/ call 401'd, and /me/ is what fires the daily
            // login reward + 'login' DailyActivity -- call it again with the
            // new token so expired-token opens still count, and use the
            // fresh user (balances, profiles) instead of the cached one.
            //
            // Its own try/catch on purpose: if this fails we must still save
            // the NEW tokens below. Falling into the outer catch would apply
            // the old (expired) access token and the now-blacklisted refresh.
            try {
                const meResponse = await nativeFetch(
                    ENDPOINTS.auth.me,
                    {
                        headers: {
                            Authorization: `Bearer ${accessToken}`,
                            'X-Client-Platform': CLIENT_PLATFORM,
                        },
                    }
                );

                if (meResponse.ok) {
                    user = await meResponse.json();
                } else {
                    console.warn(
                        '[AUTH] /me/ after refresh failed:',
                        meResponse.status
                    );
                }
            } catch (meError) {
                console.warn(
                    '[AUTH] /me/ after refresh unavailable:',
                    meError?.message
                );
            }
        }

        await applySession(
            user,
            accessToken,
            saved.refresh_token
        );

        console.log('[AUTH] Session restored successfully.');
    } catch (error) {
        console.warn(
            '[AUTH] Session could not be verified:',
            error?.message
        );

        // Offline or server error: keep the cached session
        // rather than logging out. If the token really is
        // invalid, the next authenticated request will 401
        // and the fetch wrapper / screens will clear auth.
        if (user && saved.access_token) {
            try {
                await applySession(
                    user,
                    saved.access_token,
                    saved.refresh_token
                );
                return;
            } catch (cacheError) {
                console.warn(
                    '[AUTH] Cached session could not be applied:',
                    cacheError?.message
                );
            }
        }

        useAuthStore.getState().setAuthReady();
    }
}

export function installAuthenticatedFetch() {
    if (installed) return;
    installed = true;

    global.fetch = async (input, options = {}) => {
        const url =
            typeof input === 'string'
                ? input
                : input?.url || '';

        const taggedOptions = withHeaders(options, {
            'X-Client-Platform': CLIENT_PLATFORM,
        });

        const authorization = getHeader(
            taggedOptions.headers,
            'Authorization'
        );

        const isBearer =
            authorization?.startsWith('Bearer ');

        // Public endpoints do not require token refresh.
        if (!isBearer || isAuthEndpoint(url)) {
            return nativeFetch(input, taggedOptions);
        }

        const store = useAuthStore.getState();

        const requestToken = authorization.slice(7);

        // Use the current token if a refresh has already
        // happened since this request was prepared.
        let accessToken = store.accessToken;

        if (
            accessToken &&
            requestToken !== accessToken
        ) {
            taggedOptions.headers.set(
                'Authorization',
                `Bearer ${accessToken}`
            );
        }

        let response = await nativeFetch(
            input,
            taggedOptions
        );

        if (response.status !== 401) {
            return response;
        }

        console.log(
            '[AUTH] Access token rejected. Refreshing...'
        );

        try {
            const latestToken =
                useAuthStore.getState().accessToken;

            if (
                latestToken &&
                latestToken !==
                taggedOptions.headers
                    .get('Authorization')
                    ?.slice(7)
            ) {
                accessToken = latestToken;
            } else {
                accessToken = await refreshSession();
            }

            if (!accessToken) {
                return response;
            }

            const retryOptions = withHeaders(
                taggedOptions,
                {
                    Authorization: `Bearer ${accessToken}`,
                }
            );

            response = await nativeFetch(
                input,
                retryOptions
            );

            if (response.status === 401) {
                await useAuthStore.getState().clearAuth();
            }

            return response;
        } catch (error) {
            console.warn(
                '[AUTH] Token refresh unavailable:',
                error?.message
            );

            return response;
        }
    };
}
