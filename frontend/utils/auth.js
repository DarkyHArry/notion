export const hasAuthToken = (context) => {
  const request = context?.req || context?.ctx?.req;
  const cookieHeader = request?.headers?.cookie || "";
  return cookieHeader.split(";").some((cookie) => cookie.trim().startsWith("token="));
};
