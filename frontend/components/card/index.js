import { useState } from "react";
import Link from "next/link";

import DOMPurify from "isomorphic-dompurify";

import ContextMenu from "../contextMenu";
import PageGlyph from "../pageGlyph";
import styles from "./styles.module.scss";

const Card = ({ pageId, date, content = [], deleteCard }) => {
  const [isContextMenuOpen, setIsContextMenuOpen] = useState(false);
  const textContent = content.filter((block) => block.tag !== "img");
  const validDate = date instanceof Date && !Number.isNaN(date.getTime()) ? date : new Date();
  const formattedDate = new Intl.DateTimeFormat("pt-BR", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(validDate);

  return (
    <article className={styles.cardWrapper}>
      <Link className={styles.cardLink} href={`/p/${pageId}`} aria-label="Abrir página">
        <div className={styles.card}>
          <div className={styles.cardTop}>
            <span className={styles.pageIcon}>
              <PageGlyph className={styles.pageIconGlyph} />
            </span>
            <span className={styles.date}>Atualizada {formattedDate}</span>
          </div>
          <div className={styles.content}>
            {textContent.length ? textContent.slice(0, 5).map((block, key) => {
              const HTMLTag = ["h1", "h2", "h3", "p", "blockquote"].includes(block.tag) ? block.tag : "p";
              const html = DOMPurify.sanitize(block.html || "");
              return <HTMLTag key={block._id || key} dangerouslySetInnerHTML={{ __html: html }} />;
            }) : <p className={styles.placeholder}>Página sem título</p>}
          </div>
          <span className={styles.openHint}>Abrir página <span aria-hidden="true">↗</span></span>
        </div>
      </Link>
      <button
        type="button"
        className={styles.moreButton}
        aria-label="Mais opções da página"
        aria-expanded={isContextMenuOpen}
        onClick={() => setIsContextMenuOpen((open) => !open)}
      >
        <img src="/icons/more.svg" alt="" />
      </button>
      {isContextMenuOpen && (
        <ContextMenu
          menuItems={[
            { id: "edit", label: "Editar página", action: () => { window.location.assign(`/p/${pageId}`); } },
            { id: "delete", label: "Excluir página", action: () => { setIsContextMenuOpen(false); deleteCard(pageId); } },
          ]}
          closeAction={() => setIsContextMenuOpen(false)}
        />
      )}
    </article>
  );
};

export default Card;
