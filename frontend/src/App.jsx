import {
    Navigate,
    Route,
    Routes,
    useLocation
} from "react-router";

import EventPage from "./pages/EventPage";
import HomePage from "./pages/HomePage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import ReviewPage from "./pages/ReviewPage";
import SearchPage from "./pages/SearchPage";

import { useAuth } from "./context/useAuth";
import { STATIC_MODE } from "./services/archive";


/*
 * Sends signed-out users to /login, remembering
 * where they were going so login can return them.
 * The read-only archive is open to everyone.
 */
function RequireAuth({ children }) {

    const { isAuthenticated } = useAuth();

    const location = useLocation();

    if (STATIC_MODE) {
        return children;
    }

    if (!isAuthenticated) {

        return (
            <Navigate
                to="/login"
                replace
                state={{ from: location.pathname }}
            />
        );
    }

    return children;
}


/*
 * Keeps signed-in users off the login and register pages.
 * The archive has no accounts, so these pages lead home.
 */
function GuestOnly({ children }) {

    const { isAuthenticated } = useAuth();

    const location = useLocation();

    if (STATIC_MODE) {
        return <Navigate to="/" replace />;
    }

    if (isAuthenticated) {

        return (
            <Navigate
                to={location.state?.from || "/"}
                replace
            />
        );
    }

    return children;
}


function App() {

    const {
        loading: authLoading
    } = useAuth();


    /*
     * AUTHENTICATION LOADING
     */

    if (authLoading) {

        return (
            <div className="app">

                <div className="loading-screen">

                    <div className="loading-spinner" />

                    <p>
                        Loading X-NEWS...
                    </p>

                </div>

            </div>
        );
    }


    return (
        <Routes>

            <Route
                path="/"
                element={
                    <RequireAuth>
                        <HomePage />
                    </RequireAuth>
                }
            />

            <Route
                path="/events/:id"
                element={
                    <RequireAuth>
                        <EventPage />
                    </RequireAuth>
                }
            />

            <Route
                path="/review"
                element={
                    STATIC_MODE ? (
                        <Navigate to="/" replace />
                    ) : (
                        <RequireAuth>
                            <ReviewPage />
                        </RequireAuth>
                    )
                }
            />

            <Route
                path="/search"
                element={
                    <RequireAuth>
                        <SearchPage />
                    </RequireAuth>
                }
            />

            <Route
                path="/login"
                element={
                    <GuestOnly>
                        <LoginPage />
                    </GuestOnly>
                }
            />

            <Route
                path="/register"
                element={
                    <GuestOnly>
                        <RegisterPage />
                    </GuestOnly>
                }
            />

            <Route
                path="*"
                element={
                    <Navigate to="/" replace />
                }
            />

        </Routes>
    );
}

export default App;
