import { useState } from "react";

import styles from "./styles.module.scss";

const Notice = ({ children, status, mini, dismissible, style }) => {
  const [isVisible, setIsVisible] = useState(true);

  return (
    <div
      style={{ ...style }}
      className={[
        styles.notice,
        isVisible !== true ? styles.notDisplayed : null,
        status === "SUCCESS" ? styles.successNotice : null,
        status === "ERROR" ? styles.errorNotice : null,
        mini ? styles.miniNotice : null,
      ].join(" ")}
    >
      {dismissible && (
        <span
          role="button"
          tabIndex="0"
          className={styles.dismiss}
          onClick={() => setIsVisible(false)}
        >
          <img src="/icons/close.svg" alt="" />
        </span>
      )}
      {children}
    </div>
  );
};

export default Notice;
