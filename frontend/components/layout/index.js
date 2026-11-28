import { useContext, useState } from "react";
import { useRouter } from "next/router";
import Head from "next/head";

import { UserStateContext } from "../../context/UserContext";
import ContextMenu from "../contextMenu";
import styles from "./styles.module.scss";

const Layout = ({ children }) => {
  const router = useRouter();
  const state = useContext(UserStateContext);
  const [isContextMenuOpen, setIsContextMenuOpen] = useState(false);
  const isAuth = state?.isAuth;

  const closeContextMenu = () => setIsContextMenuOpen(false);
  const handleNavigation = (path) => {
    closeContextMenu();
    router.push(path);
  };

  return (
    <div id="layoutRoot">
      <Head>
        <title>Notion Local — suas ideias, em seu lugar</title>
        <meta
          name="description"
          content="Um espaço local para escrever, organizar projetos e guardar suas ideias."
        />
        <meta name="theme-color" content="#f8f7f4" />
        <link rel="icon" type="image/svg+xml" href="/brand-reference.svg" />
      </Head>
      <header className={styles.headerBar}>
        <a className={styles.logo} href="/" aria-label="Notion Local, início">
          <img className={styles.logoMark} src="/brand-reference.svg" alt="" />
          <span>notion<span className={styles.logoLocal}>.local</span></span>
        </a>
        <nav className={styles.nav} aria-label="Navegação principal">
          <a className={styles.navLink} href="/">Início</a>
          {isAuth ? (
            <>
              <a className={styles.navLink} href="/pages">Minhas páginas</a>
              <a className={styles.navLink} href="/logout">Sair</a>
              <div className={styles.userMenu}>
                <button
                  className={styles.profileButton}
                  type="button"
                  aria-label="Abrir menu da conta"
                  aria-expanded={isContextMenuOpen}
                  onClick={() => setIsContextMenuOpen((open) => !open)}
                >
                  {state?.profile?.profileImage ? (
                    <img src={state.profile.profileImage} alt="Foto de perfil" />
                  ) : (
                    <span>{(state?.profile?.name || "U").trim().charAt(0).toUpperCase()}</span>
                  )}
                </button>
                {isContextMenuOpen && (
                  <ContextMenu
                    menuItems={[
                      { id: "pages", label: "Minhas páginas", action: () => handleNavigation("/pages") },
                      { id: "account", label: "Minha conta", action: () => handleNavigation("/account") },
                      { id: "logout", label: "Sair", action: () => handleNavigation("/logout") },
                    ]}
                    closeAction={closeContextMenu}
                    isTopNavigation
                  />
                )}
              </div>
            </>
          ) : (
            <>
              <a className={styles.navLink} href="/login">Entrar</a>
              <a className={styles.navCta} href="/signup">Criar conta <span aria-hidden="true">↗</span></a>
            </>
          )}
        </nav>
      </header>
      <main className={styles.content}>{children}</main>
      <footer className={styles.footerBar}>
        <span>Um espaço simples para suas ideias.</span>
      </footer>
    </div>
  );
};

export default Layout;
