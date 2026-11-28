import App from "next/app";
import { hasAuthToken } from "../utils/auth";
import UserProvider from "../context/UserContext";
import Layout from "../components/layout";

import "@fontsource-variable/inter/index.css";
import "@fontsource-variable/lora/index.css";
import "@fontsource-variable/lora/wght-italic.css";
import "../shared/global.scss";

const MyApp = ({ Component, pageProps, isAuthenticated }) => (
  <UserProvider isAuthenticated={isAuthenticated}>
    <Layout>
      <Component {...pageProps} />
    </Layout>
  </UserProvider>
);

MyApp.getInitialProps = async (context) => {
  const appProps = await App.getInitialProps(context);
  return {
    ...appProps,
    // HttpOnly cookies are available only during server requests. Client
    // navigation must preserve the session already held by UserProvider.
    isAuthenticated: context.ctx.req ? hasAuthToken(context.ctx) : undefined,
  };
};

export default MyApp;
