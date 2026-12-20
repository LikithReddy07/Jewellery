import { Navigate, useLocation } from "react-router";

/**
 * Every route ends in "/" (design 2.3). A path without one is replaced by the same path with "/"
 * added, keeping the search, the hash and the history state.
 */
export function TrailingSlash() {
  const { pathname, search, hash, state } = useLocation();
  if (pathname.endsWith("/")) return null;
  return <Navigate replace to={{ pathname: `${pathname}/`, search, hash }} state={state} />;
}
