import { useRef } from "react";

import styles from "./styles.module.scss";
import { useOnClickOutside } from "../../hooks";

const contextMenu = ({ menuItems, closeAction, isTopNavigation = false }) => {
  const ref = useRef();

  // Close the menu if there are any clicks outside the menu
  useOnClickOutside(ref, closeAction);

  let position = { bottom: "3rem", right: "0" };
  if (isTopNavigation) {
    position = { top: "2rem", right: "0" };
  }

  return (
    <div ref={ref} className={styles.menuWrapper} style={{ ...position }}>
      <div className={styles.menu}>
        {menuItems.map((item) => {
          return (
            <button
              key={item.id}
              type="button"
              className={styles.item}
              onClick={item.action}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default contextMenu;
