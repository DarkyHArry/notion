export const hasAuthToken = (context) => {
  const request = context?.req || context?.ctx?.req;
  const cookieHeader = request?.headers?.cookie || "";
  return cookieHeader.split(";").some((cookie) => /^token=.+$/.test(cookie.trim()));
};

// A cookie may survive an expired token or a changed JWT_KEY. Its presence
// alone must never lock visitors out of the login and signup screens.
export const isAuthenticatedOnServer = async (context) => {
  if (!hasAuthToken(context)) return false;
  try {
    const response = await fetch(`${process.env.NEXT_PUBLIC_API || "http://localhost:8080"}/users/account`, {
      headers: { Cookie: context.req?.headers.cookie || "" },
      signal: AbortSignal.timeout(5000),
    });
    return response.ok;
  } catch {
    return false;
  }
};
