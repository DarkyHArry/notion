import { useState } from "react";
import { useRouter } from "next/router";
import { createPage } from "../utils/createPage";
import { hasAuthToken } from "../utils/auth";

import Card from "../components/card";
import Notice from "../components/notice";
import styles from "../styles/pages.module.scss";

const API_URL = process.env.NEXT_PUBLIC_API || "http://localhost:8080";

const PagesPage = ({ pages = [], loadError = false }) => {
  const router = useRouter();
  const [isCreating, setIsCreating] = useState(false);
  const [cards, setCards] = useState(pages.map((data) => data.page).filter(Boolean));
  const [message, setMessage] = useState("");

  const startPage = async () => {
    if (isCreating) return;
    setIsCreating(true);
    setMessage("");
    try {
      await router.push(await createPage());
    } catch (error) {
      setMessage(error.message || "Não foi possível acessar a API.");
      setIsCreating(false);
    }
  };

  const deleteCard = async (pageId) => {
    try {
      const response = await fetch(`${API_URL}/pages/${pageId}`, {
        method: "DELETE",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
      });
      const data = await response.json();
      if (!response.ok || data.errCode) throw new Error(data.message || "Não foi possível excluir a página.");
      setCards((current) => current.filter((page) => page._id !== pageId));
      setMessage("Página excluída.");
    } catch (error) {
      setMessage(error.message || "Não foi possível excluir a página.");
    }
  };

  return (
    <section className={styles.page}>
      <div className={styles.headingRow}>
        <div>
          <div className={styles.eyebrow}>SEU ESPAÇO</div>
          <h1 className={styles.title}>Minhas páginas</h1>
          <p className={styles.description}>Notas, projetos e ideias guardadas em um só lugar.</p>
        </div>
        <button type="button" className={styles.newPage} disabled={isCreating} onClick={startPage}>{isCreating ? "Criando…" : "Criar página"} <span aria-hidden="true">＋</span></button>
      </div>

      {message && <p className={styles.message} role="status">{message}</p>}
      {loadError && <Notice status="ERROR" mini>Não foi possível carregar suas páginas. Tente novamente em instantes.</Notice>}
      {!loadError && cards.length === 0 ? (
        <div className={styles.empty}>
          <h2>Um espaço em branco, cheio de possibilidades.</h2>
          <p>Crie sua primeira página para começar a guardar as ideias que não quer perder.</p>
        </div>
      ) : (
        <div className={styles.grid}>
          {cards.map((page) => (
            <Card
              key={page._id}
              pageId={page._id}
              date={new Date(page.updatedAt)}
              content={page.blocks || []}
              deleteCard={deleteCard}
            />
          ))}
        </div>
      )}
    </section>
  );
};

export const getServerSideProps = async (context) => {
  const token = hasAuthToken(context);
  if (!token) {
    return { redirect: { destination: "/login", permanent: false } };
  }

  try {
    const response = await fetch(`${API_URL}/pages`, {
      method: "GET",
      headers: { "Content-Type": "application/json", Cookie: context.req?.headers.cookie || "" },
    });
    const data = await response.json();
    if (!response.ok || data.errCode) throw new Error(data.message || "Falha ao carregar páginas");

    const pages = await Promise.all((data.pages || []).map(async (id) => {
      const pageResponse = await fetch(`${API_URL}/pages/${id}`, {
        method: "GET",
        headers: { "Content-Type": "application/json", Cookie: context.req?.headers.cookie || "" },
      });
      return pageResponse.ok ? pageResponse.json() : null;
    }));
    return { props: { pages: pages.filter(Boolean), loadError: false } };
  } catch (error) {
    return { props: { pages: [], loadError: true } };
  }
};

export default PagesPage;
