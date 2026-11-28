import { API_URL } from "../utils/api";
import { useState, useContext } from "react";
import { useRouter } from "next/router";
import { isAuthenticatedOnServer } from "../utils/auth";

import { UserDispatchContext } from "../context/UserContext";
import Notice from "../components/notice";
import Input from "../components/input";
import styles from "../styles/auth.module.scss";

const form = {
  id: "login",
  inputs: [
    {
      id: "email",
      type: "email",
      label: "E-mail",
      required: true,
      value: "",
    },
    {
      id: "password",
      type: "password",
      label: "Senha",
      required: true,
      autoComplete: "current-password",
      value: "",
    },
  ],
  submitButton: {
    type: "submit",
    label: "Entrar",
  },
  button: {
    type: "button",
    label: "Esqueci minha senha",
  },
};

const LoginPage = () => {
  const RESET_NOTICE = { type: "", message: "" };
  const [notice, setNotice] = useState(RESET_NOTICE);
  const dispatch = useContext(UserDispatchContext);
  const router = useRouter();

  const values = {};
  form.inputs.forEach((input) => (values[input.id] = input.value));
  const [formData, setFormData] = useState(values);

  const handleInputChange = (id, value) => {
    setFormData({ ...formData, [id]: value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setNotice(RESET_NOTICE);
    try {
      const response = await fetch(
        `${API_URL}/users/login`,
        {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: formData.email,
            password: formData.password,
          }),
        }
      );
      const data = await response.json();
      if (!response.ok || data.errCode) {
        setNotice({ type: "ERROR", message: data.message });
      } else {
        dispatch({ type: "LOGIN" });
        router.push("/pages");
      }
    } catch (err) {
      console.log(err);
      setNotice({ type: "ERROR", message: "Não foi possível entrar. Confira se o backend está em execução e tente novamente." });
      dispatch({ type: "LOGOUT" });
    }
  };

  const handlePasswordReset = (e) => {
    e.preventDefault();
    router.push("/forgotPassword");
  };

  return (
    <section className={styles.shell}>
      <aside className={styles.aside}>
        <img className={styles.asideMark} src="/brand-reference.svg" alt="" />
        <blockquote className={styles.asideQuote}>Um lugar calmo para as ideias encontrarem forma.</blockquote>
      </aside>
      <div className={styles.formPanel}>
        <div className={styles.eyebrow}>BEM-VINDO DE VOLTA</div>
        <h1 className={styles.heading}>Entre no seu espaço</h1>
        <p className={styles.intro}>Acesse suas páginas e continue de onde parou.</p>
      <form className={styles.form} id={form.id} onSubmit={handleSubmit}>
        {form.inputs.map((input, key) => {
          return (
            <Input
              key={key}
              formId={form.id}
              id={input.id}
              type={input.type}
              label={input.label}
              required={input.required}
              autoComplete={input.autoComplete}
              value={formData[input.id]}
              setValue={(value) => handleInputChange(input.id, value)}
            />
          );
        })}
        {notice.message && (
          <Notice status={notice.type} mini>
            {notice.message}
          </Notice>
        )}
        <button type={form.submitButton.type}>{form.submitButton.label}</button>
        <button className={styles.secondaryAction} type={form.button.type} onClick={handlePasswordReset}>
          {form.button.label}
        </button>
      </form>
      <p className={styles.footnote}>Ainda não tem conta? <a href="/signup">Criar uma conta</a></p>
      </div>
    </section>
  );
};

export const getServerSideProps = async (context) => {
  const token = await isAuthenticatedOnServer(context);
  if (token) {
    return { redirect: { destination: "/account", permanent: false } };
  }
  return { props: {} };
};

export default LoginPage;
