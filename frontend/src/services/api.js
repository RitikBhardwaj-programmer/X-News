import {
    STATIC_MODE,
    getArchivedEventPart,
    getArchivedEvents,
    readOnlyError,
    searchArchive
} from "./archive";

const API_BASE_URL =
    import.meta.env.VITE_API_URL;


function authHeaders() {

    const token =
        localStorage.getItem("xnews_token");

    return token
        ? {
            Authorization: `Bearer ${token}`
        }
        : {};
}


async function handleResponse(response) {

    if (!response.ok) {

        const text =
            await response.text();

        const error =
            new Error(
                text ||
                `Request failed (${response.status})`
            );

        error.status = response.status;

        throw error;
    }

    return response.json();
}


export async function login(
    email,
    password
) {

    if (STATIC_MODE) {
        return readOnlyError();
    }

    const response =
        await fetch(
            `${API_BASE_URL}/auth/login`,
            {
                method: "POST",

                headers: {
                    "Content-Type":
                        "application/json"
                },

                body: JSON.stringify({
                    email,
                    password
                })
            }
        );

    return handleResponse(response);
}


export async function register(
    name,
    email,
    password
) {

    if (STATIC_MODE) {
        return readOnlyError();
    }

    const response =
        await fetch(
            `${API_BASE_URL}/auth/register`,
            {
                method: "POST",

                headers: {
                    "Content-Type":
                        "application/json"
                },

                body: JSON.stringify({
                    name,
                    email,
                    password
                })
            }
        );

    return handleResponse(response);
}


export async function getCurrentUser(token) {

    if (STATIC_MODE) {
        return readOnlyError();
    }

    const response =
        await fetch(
            `${API_BASE_URL}/users/me`,
            {
                headers: {
                    Authorization:
                        `Bearer ${token}`
                }
            }
        );

    return handleResponse(response);
}


export async function getEvents() {

    if (STATIC_MODE) {
        return getArchivedEvents();
    }

    const response =
        await fetch(
            `${API_BASE_URL}/events`,
            {
                headers: {
                    ...authHeaders()
                }
            }
        );

    return handleResponse(response);
}


export async function getEvent(id) {

    if (STATIC_MODE) {
        return getArchivedEventPart(id, "event");
    }

    const response =
        await fetch(
            `${API_BASE_URL}/events/${id}`,
            {
                headers: {
                    ...authHeaders()
                }
            }
        );

    return handleResponse(response);
}


export async function getEventTimeline(id) {

    if (STATIC_MODE) {
        return getArchivedEventPart(id, "timeline");
    }

    const response =
        await fetch(
            `${API_BASE_URL}/events/${id}/timeline`,
            {
                headers: {
                    ...authHeaders()
                }
            }
        );

    return handleResponse(response);
}


export async function getEventEntities(id) {

    if (STATIC_MODE) {
        return getArchivedEventPart(id, "entities");
    }

    const response =
        await fetch(
            `${API_BASE_URL}/events/${id}/entities`,
            {
                headers: {
                    ...authHeaders()
                }
            }
        );

    return handleResponse(response);
}


export async function getEventMatches(id) {

    if (STATIC_MODE) {
        return getArchivedEventPart(id, "matches");
    }

    const response =
        await fetch(
            `${API_BASE_URL}/events/${id}/matches`,
            {
                headers: {
                    ...authHeaders()
                }
            }
        );

    return handleResponse(response);
}


export async function searchArticles(query) {

    if (STATIC_MODE) {
        return searchArchive(query);
    }

    const response =
        await fetch(
            `${API_BASE_URL}/search?q=${encodeURIComponent(query)}`,
            {
                headers: {
                    ...authHeaders()
                }
            }
        );

    return handleResponse(response);
}


export async function getEventCoverage(id) {

    if (STATIC_MODE) {
        return getArchivedEventPart(id, "coverage");
    }

    const response =
        await fetch(
            `${API_BASE_URL}/events/${id}/coverage`,
            {
                headers: {
                    ...authHeaders()
                }
            }
        );

    return handleResponse(response);
}


export async function getEventClaims(id) {

    if (STATIC_MODE) {
        return getArchivedEventPart(id, "claims");
    }

    const response =
        await fetch(
            `${API_BASE_URL}/events/${id}/claims`,
            {
                headers: {
                    ...authHeaders()
                }
            }
        );

    return handleResponse(response);
}


// Admin only: claims waiting for (or after) review.
export async function getClaimsForReview(status) {

    if (STATIC_MODE) {
        return readOnlyError();
    }

    const response =
        await fetch(
            `${API_BASE_URL}/admin/claims?status=${encodeURIComponent(status)}`,
            {
                headers: {
                    ...authHeaders()
                }
            }
        );

    return handleResponse(response);
}


export async function reviewClaim(id, decision) {

    if (STATIC_MODE) {
        return readOnlyError();
    }

    const response =
        await fetch(
            `${API_BASE_URL}/admin/claims/${id}/review`,
            {
                method: "POST",

                headers: {
                    "Content-Type":
                        "application/json",
                    ...authHeaders()
                },

                body: JSON.stringify({
                    decision
                })
            }
        );

    return handleResponse(response);
}


export async function analyzeEvent(id) {

    if (STATIC_MODE) {
        return readOnlyError();
    }

    const response =
        await fetch(
            `${API_BASE_URL}/events/${id}/analyze`,
            {
                method: "POST",

                headers: {
                    ...authHeaders()
                }
            }
        );

    return handleResponse(response);
}