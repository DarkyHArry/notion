import Link from "next/link";

import EditablePage from "../../components/editablePage/index";
import styles from "../../styles/editor.module.scss";

const Page = ({ pid, blocks, err }) => {
  if (err) return <EditablePage id={pid} fetchedBlocks={blocks} err={err} />;

  return (
    <div className={styles.editorShell}>
      <div className={styles.editorToolbar}>
        <div className={styles.breadcrumbs}>
          <Link href="/">Meu espaço</Link>
          <span aria-hidden="true">/</span>
          <span>Nova página</span>
        </div>
        <div className={styles.saveState}>
          <span aria-hidden="true" />
          Salvo no espaço local
        </div>
      </div>
      <div className={styles.editorPaper}>
        <div className={styles.pageIcon} aria-hidden="true">✳</div>
        <div className={styles.editorHint}>
          <span>UMA PÁGINA EM BRANCO</span>
          <span>Digite <kbd>/</kbd> para ver os blocos</span>
        </div>
        <EditablePage id={pid} fetchedBlocks={blocks} err={false} />
      </div>
      <div className={styles.editorFooter}>
        <span>Suas alterações são guardadas no arquivo JSON local.</span>
        <Link href="/pages">Voltar às páginas <span aria-hidden="true">↗</span></Link>
      </div>
    </div>
  );
};

export const getServerSideProps = async (context) => {
  const pageId = context.query.pid;
  const req = context.req;
  try {
    const response = await fetch(
      `${process.env.NEXT_PUBLIC_API}/pages/${pageId}`,
      {
        method: "GET",
        credentials: "include",
        // Forward the authentication cookie to the backend
        headers: {
          "Content-Type": "application/json",
          Cookie: req ? req.headers.cookie : undefined,
        },
      }
    );
    const data = await response.json();
    return {
      props: { blocks: data.page.blocks, pid: pageId, err: false },
    };
  } catch (err) {
    console.log(err);
    return { props: { blocks: null, pid: null, err: true } };
  }
};

export default Page;
