import { useContext, useEffect, useState } from "react";
import { useRouter } from "next/router";
import { UserDispatchContext } from "../context/UserContext";

const LogoutPage = () => {
  const router = useRouter();
  const dispatch = useContext(UserDispatchContext);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    fetch(`${process.env.NEXT_PUBLIC_API || "http://localhost:8080"}/users/logout`, {
      method: "POST", credentials: "include",
    }).then((response) => {
      if (!response.ok) throw new Error("Não foi possível sair. Tente novamente.");
      if (active) {
        dispatch({ type: "LOGOUT" });
        router.replace("/login");
      }
    }).catch(() => { if (active) setError("Não foi possível sair. Verifique a API e recarregue para tentar novamente."); });
    return () => { active = false; };
  }, [dispatch, router]);
  return <p role="status">{error || "Saindo da conta…"}</p>;
};
export default LogoutPage;
