import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";

import { useAuth } from "../context/useAuth";
import { STATIC_MODE, getArchiveMeta } from "../services/archive";
import { getTheme, saveTheme } from "../utils/theme";


function formatSnapshotDate(iso) {

    const date = new Date(iso);

    return Number.isNaN(date.getTime())
        ? null
        : date.toLocaleDateString(undefined, {
            day: "numeric",
            month: "long",
            year: "numeric"
        });
}


function Header() {

    const {
        user,
        logout
    } = useAuth();

    const [theme, setTheme] =
        useState(getTheme);

    const [searchParams] =
        useSearchParams();

    const [query, setQuery] =
        useState(searchParams.get("q") || "");

    const navigate =
        useNavigate();

    const [snapshotDate, setSnapshotDate] =
        useState(null);


    useEffect(() => {

        if (!STATIC_MODE) {
            return;
        }

        getArchiveMeta()
            .then((meta) =>
                setSnapshotDate(formatSnapshotDate(meta.snapshotAt))
            )
            .catch(() => setSnapshotDate(null));

    }, []);


    function submitSearch(submitEvent) {

        submitEvent.preventDefault();

        const text = query.trim();

        if (text) {
            navigate(`/search?q=${encodeURIComponent(text)}`);
        }
    }


    function toggleTheme() {

        const next =
            theme === "dark"
                ? "light"
                : "dark";

        saveTheme(next);
        setTheme(next);
    }


    return (
        <header className="header">

            <div className="header-inner">

                <Link
                    to="/"
                    className="logo"
                >
                    X-NEWS
                </Link>


                <div className="header-actions">

                    <form
                        className="header-search"
                        role="search"
                        onSubmit={submitSearch}
                    >
                        <input
                            type="search"
                            value={query}
                            onChange={(changeEvent) =>
                                setQuery(changeEvent.target.value)
                            }
                            placeholder="Search articles"
                            aria-label="Search articles"
                            maxLength={200}
                        />
                    </form>

                    {user?.role === "ADMIN" && (
                        <Link
                            to="/review"
                            className="logout-button"
                        >
                            Review
                        </Link>
                    )}

                    {!STATIC_MODE && (
                        <span className="user-email">
                            {user?.email}
                        </span>
                    )}

                    <button
                        className="theme-toggle"
                        onClick={toggleTheme}
                        aria-label={
                            theme === "dark"
                                ? "Switch to light theme"
                                : "Switch to dark theme"
                        }
                        title={
                            theme === "dark"
                                ? "Light theme"
                                : "Dark theme"
                        }
                    >
                        {theme === "dark" ? "☀" : "☾"}
                    </button>

                    {!STATIC_MODE && (
                        <button
                            className="logout-button"
                            onClick={logout}
                        >
                            Logout
                        </button>
                    )}

                </div>

            </div>

            {STATIC_MODE && (
                <p className="archive-banner">
                    Archive: X-NEWS stopped collecting news
                    {snapshotDate ? ` on ${snapshotDate}` : ""}.
                    {" "}Events and articles are read-only.
                </p>
            )}

        </header>
    );
}

export default Header;
