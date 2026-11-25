import { useState } from "react";
import { useRouter } from "next/router";

import { createPage } from "../utils/createPage";
import PageGlyph from "../components/pageGlyph";
import styles from "../styles/home.module.scss";

const HomePage = () => {
  const router = useRouter();
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState("");

  const startPage = async () => {
    if (isCreating) return;
    setIsCreating(true);
    setError("");
    try {
      await router.push(await createPage());
    } catch (requestError) {
      setError(requestError.message || "O servidor local não respondeu.");
      setIsCreating(false);
    }
  };

  return (
    <div className={styles.home}>
      <section className={styles.hero}>
        <div className={styles.heroCopy}>
          <div className={styles.eyebrow}>
            <span className={styles.eyebrowDot} />
            SEU ESPAÇO DE TRABALHO
          </div>
          <h1>
            Suas ideias,
            <br />
            <em>em seu lugar.</em>
          </h1>
          <p>
            Um espaço tranquilo para escrever, organizar projetos e dar forma
            ao que você está pensando.
          </p>
          <div className={styles.heroActions}>
            <button
              type="button"
              className={styles.primaryButton}
              onClick={startPage}
              disabled={isCreating}
            >
              <span aria-hidden="true">＋</span>
              {isCreating ? "Abrindo seu espaço…" : "Criar uma página"}
            </button>
            <a className={styles.secondaryButton} href="/pages">
              Ver minhas páginas <span aria-hidden="true">↗</span>
            </a>
          </div>
          {error && (
            <p className={styles.error} role="alert">
              {error} Confira se o backend local está em execução.
            </p>
          )}
          <div className={styles.localNote}>
            <span className={styles.localIcon} aria-hidden="true">⌂</span>
            <span>Seus dados ficam no backend local em formato JSON.</span>
          </div>
        </div>

        <div className={styles.previewStage} aria-label="Prévia de uma página" role="img">
          <div className={styles.previewGlow} />
          <div className={styles.previewCard}>
            <div className={styles.previewTopbar}>
              <div className={styles.previewDots}>
                <span /><span /><span />
              </div>
              <span className={styles.previewPath}>Meu espaço&nbsp; / &nbsp;Notas</span>
              <span className={styles.previewMore}>···</span>
            </div>
            <div className={styles.previewPage}>
              <div className={styles.pageEmoji}>
                <PageGlyph className={styles.pageEmojiGlyph} />
              </div>
              <div className={styles.previewTitle}>Uma ideia de cada vez</div>
              <div className={styles.previewDescription}>
                Um lugar para começar, sem precisar ter tudo resolvido.
              </div>
              <div className={styles.previewDivider} />
              <div className={styles.previewLine}>
                <span className={styles.check}>✓</span>
                <span>Escreva o que está na cabeça</span>
              </div>
              <div className={styles.previewLine}>
                <span className={styles.emptyCheck} />
                <span>Organize quando fizer sentido</span>
              </div>
              <div className={styles.previewLine}>
                <span className={styles.emptyCheck} />
                <span>Continue de onde parou</span>
              </div>
              <div className={styles.previewCallout}>
                <span className={styles.calloutDot} aria-hidden="true" />
                <span>Pressione <kbd>Enter</kbd> para continuar escrevendo</span>
              </div>
            </div>
          </div>
          <div className={styles.floatingNote}>
            <span className={styles.floatingIcon} aria-hidden="true">✎</span>
            <span><strong>Seu próximo capítulo</strong><small>começa com uma linha.</small></span>
          </div>
          <div className={styles.orbit} aria-hidden="true" />
        </div>
      </section>

      <section className={styles.startSection}>
        <div className={styles.sectionHeading}>
          <div>
            <div className={styles.sectionLabel}>UM BOM COMEÇO</div>
            <h2>O que você quer tirar do papel?</h2>
          </div>
          <span className={styles.sectionAside}>Simples por natureza. Seu por inteiro.</span>
        </div>
        <div className={styles.startGrid}>
          <button className={styles.startCard} type="button" onClick={startPage} disabled={isCreating}>
            <span className={styles.startIcon}>＋</span>
            <span className={styles.startCardText}>
              <strong>Começar em branco</strong>
              <small>Abra uma página e deixe a ideia crescer.</small>
            </span>
            <span className={styles.cardArrow} aria-hidden="true">↗</span>
          </button>
          <a className={styles.startCard} href="/pages">
            <span className={`${styles.startIcon} ${styles.pagesIcon}`} aria-hidden="true">▤</span>
            <span className={styles.startCardText}>
              <strong>Voltar às páginas</strong>
              <small>Encontre suas notas e continue de onde parou.</small>
            </span>
            <span className={styles.cardArrow} aria-hidden="true">↗</span>
          </a>
        </div>
      </section>
    </div>
  );
};

export default HomePage;
